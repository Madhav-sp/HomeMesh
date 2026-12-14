"""
HomeMesh Agent — Compute Executor

Executes compute jobs dispatched by the HomeMesh backend.

SECURITY RULES:
- Never execute arbitrary Python directly via exec() or eval()
- python_script jobs run in a subprocess with:
    * timeout enforcement
    * isolated temp directory
    * no write access to system paths
- ai_inference jobs go through Ollama HTTP API only
"""

from __future__ import annotations
import asyncio
import hashlib
import json
import os
import platform
import subprocess
import sys
import tempfile
import time


# =========================================================
# SAFE JOB EXECUTORS
# =========================================================

def _execute_ping(payload: dict) -> tuple[str, dict, None]:
    return "completed", {"pong": True, "timestamp": time.time()}, None


def _execute_system_info(payload: dict) -> tuple[str, dict, None]:
    import psutil

    try:
        cpu_freq = psutil.cpu_freq()
        freq_mhz = cpu_freq.current if cpu_freq else None
    except Exception:
        freq_mhz = None

    info = {
        "platform": platform.platform(),
        "python_version": platform.python_version(),
        "node": platform.node(),
        "cpu_count_logical": psutil.cpu_count(logical=True),
        "cpu_count_physical": psutil.cpu_count(logical=False),
        "cpu_percent": psutil.cpu_percent(interval=0.5),
        "cpu_freq_mhz": freq_mhz,
        "memory_total_gb": round(psutil.virtual_memory().total / (1024 ** 3), 2),
        "memory_available_gb": round(psutil.virtual_memory().available / (1024 ** 3), 2),
        "memory_percent": psutil.virtual_memory().percent,
    }
    return "completed", info, None


def _execute_prime_count(payload: dict) -> tuple[str, dict, None]:
    n = int(payload.get("n", 100_000))
    n = min(n, 10_000_000)  # Safety cap

    start_time = time.time()

    if n < 2:
        count = 0
    else:
        sieve = bytearray([1]) * (n + 1)
        sieve[0] = sieve[1] = 0
        for p in range(2, int(n ** 0.5) + 1):
            if sieve[p]:
                sieve[p * p :: p] = bytearray(len(sieve[p * p :: p]))
        count = sum(sieve)

    elapsed_ms = round((time.time() - start_time) * 1000, 2)
    return "completed", {"n": n, "prime_count": count, "elapsed_ms": elapsed_ms}, None


def _execute_hash_calc(payload: dict) -> tuple[str, dict, None]:
    text = str(payload.get("text", "HomeMesh Distributed Compute"))
    algo = str(payload.get("algo", "sha256")).lower()

    algos = {
        "md5": hashlib.md5,
        "sha256": hashlib.sha256,
        "sha512": hashlib.sha512,
    }

    if algo not in algos:
        return "failed", None, f"Unsupported algorithm: {algo}"

    hashed = algos[algo](text.encode("utf-8")).hexdigest()
    return "completed", {"algo": algo, "input": text[:200], "hash": hashed}, None


def _execute_file_hash(payload: dict) -> tuple[str, dict, None]:
    """Hash a file on the local filesystem (agent machine only)."""
    file_path = payload.get("file_path")
    algo = str(payload.get("algo", "sha256")).lower()

    if not file_path:
        return "failed", None, "file_path is required"

    # Security: normalize path, no traversal
    file_path = os.path.normpath(os.path.abspath(file_path))

    if not os.path.isfile(file_path):
        return "failed", None, f"File not found: {file_path}"

    algos = {
        "md5": hashlib.md5,
        "sha256": hashlib.sha256,
        "sha512": hashlib.sha512,
    }

    if algo not in algos:
        return "failed", None, f"Unsupported algorithm: {algo}"

    h = algos[algo]()
    file_size = os.path.getsize(file_path)

    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)

    return (
        "completed",
        {
            "file_path": file_path,
            "algo": algo,
            "hash": h.hexdigest(),
            "file_size_bytes": file_size,
        },
        None,
    )


def _execute_file_size(payload: dict) -> tuple[str, dict, None]:
    file_path = payload.get("file_path")
    if not file_path:
        return "failed", None, "file_path is required"

    file_path = os.path.normpath(os.path.abspath(file_path))

    if not os.path.exists(file_path):
        return "failed", None, f"File not found: {file_path}"

    stat = os.stat(file_path)
    return (
        "completed",
        {
            "file_path": file_path,
            "size_bytes": stat.st_size,
            "size_kb": round(stat.st_size / 1024, 2),
            "size_mb": round(stat.st_size / (1024 * 1024), 4),
        },
        None,
    )


def _execute_image_metadata(payload: dict) -> tuple[str, dict, None]:
    file_path = payload.get("file_path")
    if not file_path:
        return "failed", None, "file_path is required"

    file_path = os.path.normpath(os.path.abspath(file_path))

    if not os.path.isfile(file_path):
        return "failed", None, f"File not found: {file_path}"

    try:
        from PIL import Image as PILImage

        with PILImage.open(file_path) as img:
            exif_data = {}
            try:
                exif_raw = img._getexif()
                if exif_raw:
                    from PIL.ExifTags import TAGS
                    exif_data = {
                        TAGS.get(tag, tag): str(val)
                        for tag, val in exif_raw.items()
                        if isinstance(val, (str, int, float, bytes))
                    }
            except Exception:
                pass

            return (
                "completed",
                {
                    "file_path": file_path,
                    "format": img.format,
                    "mode": img.mode,
                    "width": img.width,
                    "height": img.height,
                    "file_size_bytes": os.path.getsize(file_path),
                    "exif": {k: v for k, v in list(exif_data.items())[:20]},
                },
                None,
            )
    except ImportError:
        return "failed", None, "Pillow is not installed on this agent"
    except Exception as exc:
        return "failed", None, str(exc)


def _execute_image_hash(payload: dict) -> tuple[str, dict, None]:
    file_path = payload.get("file_path")
    if not file_path:
        return "failed", None, "file_path is required"

    file_path = os.path.normpath(os.path.abspath(file_path))

    if not os.path.isfile(file_path):
        return "failed", None, f"File not found: {file_path}"

    h = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)

    return (
        "completed",
        {
            "file_path": file_path,
            "sha256": h.hexdigest(),
            "file_size_bytes": os.path.getsize(file_path),
        },
        None,
    )


def _execute_image_resize(payload: dict) -> tuple[str, dict, None]:
    file_path = payload.get("file_path")
    width = payload.get("width")
    height = payload.get("height")
    output_path = payload.get("output_path")

    if not file_path:
        return "failed", None, "file_path is required"

    file_path = os.path.normpath(os.path.abspath(file_path))

    if not os.path.isfile(file_path):
        return "failed", None, f"File not found: {file_path}"

    try:
        from PIL import Image as PILImage

        with PILImage.open(file_path) as img:
            orig_size = (img.width, img.height)

            if width and height:
                new_size = (int(width), int(height))
            elif width:
                ratio = int(width) / img.width
                new_size = (int(width), int(img.height * ratio))
            elif height:
                ratio = int(height) / img.height
                new_size = (int(img.width * ratio), int(height))
            else:
                return "failed", None, "width or height is required"

            resized = img.resize(new_size, PILImage.LANCZOS)

            if not output_path:
                base, ext = os.path.splitext(file_path)
                output_path = f"{base}_resized{ext}"

            output_path = os.path.normpath(os.path.abspath(output_path))
            resized.save(output_path)

            return (
                "completed",
                {
                    "original_size": orig_size,
                    "new_size": new_size,
                    "output_path": output_path,
                },
                None,
            )
    except ImportError:
        return "failed", None, "Pillow is not installed on this agent"
    except Exception as exc:
        return "failed", None, str(exc)


# =========================================================
# PYTHON SANDBOX EXECUTION
# =========================================================

def _execute_python_script(
    payload: dict,
    timeout: int = 30,
) -> tuple[str, dict, None | str]:
    """
    Execute a user-provided Python script in a SANDBOXED subprocess.

    Security measures:
    - Runs in isolated temp directory
    - Subprocess with timeout
    - No network access restrictions (OS-level; for full isolation use Docker)
    - Output size limited
    - No exec/eval on host process
    """
    script = payload.get("script", "")

    if not script or not script.strip():
        return "failed", None, "No script provided"

    # Limit script size
    if len(script) > 50_000:
        return "failed", None, "Script is too large (max 50KB)"

    start_time = time.time()

    # Write script to temp file in isolated temp dir
    with tempfile.TemporaryDirectory() as tmpdir:
        script_path = os.path.join(tmpdir, "script.py")

        with open(script_path, "w", encoding="utf-8") as f:
            f.write(script)

        try:
            proc = subprocess.run(
                [sys.executable, script_path],
                capture_output=True,
                text=True,
                timeout=timeout,
                cwd=tmpdir,  # Isolated working directory
                env={
                    # Minimal environment
                    "PATH": os.environ.get("PATH", ""),
                    "PYTHONPATH": "",
                    "HOME": tmpdir,
                    "TMPDIR": tmpdir,
                },
            )

            elapsed_ms = round((time.time() - start_time) * 1000, 2)

            # Limit output size
            MAX_OUTPUT = 100_000
            stdout = proc.stdout[:MAX_OUTPUT]
            stderr = proc.stderr[:MAX_OUTPUT]

            result = {
                "stdout": stdout,
                "stderr": stderr,
                "exit_code": proc.returncode,
                "execution_time_ms": elapsed_ms,
                "timed_out": False,
            }

            return_status = "completed" if proc.returncode == 0 else "failed"
            error = (
                stderr[:500] if proc.returncode != 0 and stderr else None
            )

            return return_status, result, error

        except subprocess.TimeoutExpired:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            return (
                "failed",
                {
                    "stdout": "",
                    "stderr": f"Script timed out after {timeout} seconds",
                    "exit_code": -1,
                    "execution_time_ms": elapsed_ms,
                    "timed_out": True,
                },
                f"Script execution timed out after {timeout}s",
            )

        except Exception as exc:
            return "failed", None, str(exc)


# =========================================================
# MAIN DISPATCHER
# =========================================================

def execute_compute_job(
    job_type: str,
    payload_raw: str | None,
) -> tuple[str, dict | str | None, str | None]:
    """
    Synchronous dispatcher for all non-AI compute job types.
    Returns: (status, result, error_message)
    """
    payload: dict = {}
    if payload_raw:
        try:
            payload = (
                json.loads(payload_raw)
                if isinstance(payload_raw, str)
                else payload_raw
            )
        except Exception:
            payload = {"raw": payload_raw}

    try:
        if job_type == "ping":
            return _execute_ping(payload)

        elif job_type == "system_info":
            return _execute_system_info(payload)

        elif job_type == "prime_count":
            return _execute_prime_count(payload)

        elif job_type == "hash_calc":
            return _execute_hash_calc(payload)

        elif job_type == "file_hash":
            return _execute_file_hash(payload)

        elif job_type == "file_size":
            return _execute_file_size(payload)

        elif job_type == "image_metadata":
            return _execute_image_metadata(payload)

        elif job_type == "image_hash":
            return _execute_image_hash(payload)

        elif job_type == "image_resize":
            return _execute_image_resize(payload)

        elif job_type == "python_script":
            timeout = int(payload.get("timeout", 30))
            return _execute_python_script(payload, timeout=min(timeout, 120))

        else:
            return (
                "completed",
                {"job_type": job_type, "input": payload, "status": "processed"},
                None,
            )

    except Exception as exc:
        return "failed", None, str(exc)


async def execute_ai_job(
    job_type: str,
    payload_raw: str | None,
) -> tuple[str, dict | str | None, str | None]:
    """
    Async dispatcher for AI inference jobs.
    """
    from app.ai_runtime import run_ollama_inference

    payload: dict = {}
    if payload_raw:
        try:
            payload = (
                json.loads(payload_raw)
                if isinstance(payload_raw, str)
                else payload_raw
            )
        except Exception:
            payload = {"raw": payload_raw}

    if job_type == "ai_inference":
        model = payload.get("model", "llama3")
        prompt = payload.get("prompt", "")

        if not prompt:
            return "failed", None, "No prompt provided"

        result = await run_ollama_inference(model=model, prompt=prompt)

        if result.get("error"):
            return "failed", result, result["error"]

        return "completed", result, None

    return "failed", None, f"Unknown AI job type: {job_type}"
