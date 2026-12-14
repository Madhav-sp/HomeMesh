"""
HomeMesh Agent — AI Runtime

Handles local AI inference via Ollama (or other compatible runtimes).
The agent never requires Ollama to be installed — it's best-effort.
"""

from __future__ import annotations
import time


OLLAMA_BASE_URL = "http://localhost:11434"


async def run_ollama_inference(
    model: str,
    prompt: str,
    timeout: float = 120.0,
) -> dict:
    """
    Run an inference request through Ollama.

    Returns:
        {
            "response": str,
            "model": str,
            "done": bool,
            "execution_time_ms": float,
            "error": str | None,
        }
    """
    import httpx

    start_time = time.time()

    try:
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
        }

        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(
                f"{OLLAMA_BASE_URL}/api/generate",
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

        elapsed_ms = round((time.time() - start_time) * 1000, 2)

        return {
            "response": data.get("response", ""),
            "model": data.get("model", model),
            "done": data.get("done", True),
            "execution_time_ms": elapsed_ms,
            "error": None,
        }

    except httpx.ConnectError:
        elapsed_ms = round((time.time() - start_time) * 1000, 2)
        return {
            "response": None,
            "model": model,
            "done": False,
            "execution_time_ms": elapsed_ms,
            "error": f"Ollama is not running on this machine (connection to {OLLAMA_BASE_URL} refused). Please install Ollama from https://ollama.com and run 'ollama serve' or 'ollama run {model}'.",
        }
    except Exception as exc:
        elapsed_ms = round((time.time() - start_time) * 1000, 2)
        err_msg = str(exc)
        if "connection" in err_msg.lower() or "10061" in err_msg:
            err_msg = f"Ollama is not running on this machine (connection to {OLLAMA_BASE_URL} refused). Please install Ollama from https://ollama.com and run 'ollama serve' or 'ollama run {model}'."
        return {
            "response": None,
            "model": model,
            "done": False,
            "execution_time_ms": elapsed_ms,
            "error": err_msg,
        }


async def list_ollama_models() -> list[str]:
    """
    List available models from Ollama.
    Returns empty list if Ollama is not available.
    """
    try:
        import httpx
        async with httpx.AsyncClient(timeout=3.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if response.status_code == 200:
                data = response.json()
                return [
                    m.get("name", "")
                    for m in data.get("models", [])
                    if m.get("name")
                ]
    except Exception:
        pass
    return []


run_ai_inference = run_ollama_inference
detect_ai_runtime = list_ollama_models
