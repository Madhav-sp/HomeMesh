"""
HomeMesh Agent — Capability Detector

Detects hardware capabilities without failing the agent.
All detection functions are best-effort and return None on failure.
"""

from __future__ import annotations
import asyncio
import subprocess
import json


# =========================================================
# GPU DETECTION
# =========================================================

def detect_gpu() -> dict:
    """
    Attempt to detect GPU information.
    Returns dict with gpu_available, gpu_name, gpu_memory_mb.
    Never raises — returns safe defaults on failure.
    """
    result = {
        "gpu_available": False,
        "gpu_name": None,
        "gpu_memory_mb": None,
    }

    # Method 1: Try pynvml (NVIDIA)
    try:
        import pynvml
        pynvml.nvmlInit()
        count = pynvml.nvmlDeviceGetCount()
        if count > 0:
            handle = pynvml.nvmlDeviceGetHandleByIndex(0)
            name = pynvml.nvmlDeviceGetName(handle)
            if isinstance(name, bytes):
                name = name.decode("utf-8")
            mem_info = pynvml.nvmlDeviceGetMemoryInfo(handle)
            result["gpu_available"] = True
            result["gpu_name"] = name
            result["gpu_memory_mb"] = round(mem_info.total / (1024 * 1024))
        pynvml.nvmlShutdown()
        return result
    except Exception:
        pass

    # Method 2: Try nvidia-smi via subprocess
    try:
        proc = subprocess.run(
            [
                "nvidia-smi",
                "--query-gpu=name,memory.total",
                "--format=csv,noheader,nounits",
            ],
            capture_output=True,
            text=True,
            timeout=5,
        )
        if proc.returncode == 0 and proc.stdout.strip():
            lines = proc.stdout.strip().splitlines()
            if lines:
                parts = lines[0].split(",")
                name = parts[0].strip() if len(parts) > 0 else None
                mem_mb_str = parts[1].strip() if len(parts) > 1 else None
                result["gpu_available"] = True
                result["gpu_name"] = name
                result["gpu_memory_mb"] = (
                    int(mem_mb_str) if mem_mb_str and mem_mb_str.isdigit() else None
                )
                return result
    except Exception:
        pass

    # Method 3: Windows — WMIC
    try:
        import platform
        if platform.system() == "Windows":
            proc = subprocess.run(
                ["wmic", "path", "win32_VideoController", "get", "Name,AdapterRAM", "/format:csv"],
                capture_output=True,
                text=True,
                timeout=5,
            )
            if proc.returncode == 0:
                lines = [l for l in proc.stdout.strip().splitlines() if l.strip() and "Node" not in l]
                for line in lines:
                    parts = line.split(",")
                    if len(parts) >= 3:
                        adapter_ram = parts[1].strip()
                        name = parts[2].strip()
                        if name and "Microsoft" not in name:
                            result["gpu_available"] = True
                            result["gpu_name"] = name
                            try:
                                result["gpu_memory_mb"] = round(int(adapter_ram) / (1024 * 1024))
                            except Exception:
                                pass
                            return result
    except Exception:
        pass

    return result


detect_gpu_capability = detect_gpu


# =========================================================
# AI RUNTIME DETECTION
# =========================================================

async def detect_ollama() -> dict:
    """
    Detect if Ollama is running and what models are available.
    Returns dict with ai_runtime, ai_models.
    """
    result = {
        "ai_runtime": None,
        "ai_models": [],
    }

    try:
        import httpx
        async with httpx.AsyncClient(timeout=3.0) as client:
            response = await client.get("http://localhost:11434/api/tags")
            if response.status_code == 200:
                data = response.json()
                models = [
                    m.get("name", "") for m in data.get("models", [])
                    if m.get("name")
                ]
                result["ai_runtime"] = "ollama"
                result["ai_models"] = models
    except Exception:
        pass

    return result


# =========================================================
# COMBINED CAPABILITY DETECTION
# =========================================================

async def detect_capabilities() -> dict:
    """
    Detect all device capabilities.
    Returns a dict ready to merge into the heartbeat payload.
    Never raises.
    """
    capabilities = {}

    # GPU detection (synchronous, run in thread)
    try:
        gpu_info = detect_gpu()
        capabilities.update(gpu_info)
    except Exception as exc:
        print(f"GPU detection failed: {exc}")
        capabilities.update(
            {
                "gpu_available": False,
                "gpu_name": None,
                "gpu_memory_mb": None,
            }
        )

    # AI runtime detection (async)
    try:
        ollama_info = await detect_ollama()
        if ollama_info.get("ai_runtime"):
            capabilities.update(ollama_info)
        else:
            capabilities["ai_runtime"] = None
            capabilities["ai_models"] = []
    except Exception as exc:
        print(f"AI runtime detection failed: {exc}")
        capabilities["ai_runtime"] = None
        capabilities["ai_models"] = []

    return capabilities
