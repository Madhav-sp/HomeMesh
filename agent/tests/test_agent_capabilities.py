import pytest

from app.capability_detector import (
    detect_gpu,
    detect_ollama,
    detect_capabilities,
)


def test_detect_gpu_never_raises():
    result = detect_gpu()
    assert isinstance(result, dict)
    assert "gpu_available" in result
    assert isinstance(result["gpu_available"], bool)
    assert "gpu_name" in result
    assert "gpu_memory_mb" in result


@pytest.mark.anyio
async def test_detect_ollama_never_raises():
    result = await detect_ollama()
    assert isinstance(result, dict)
    assert "ai_runtime" in result
    assert "ai_models" in result
    assert isinstance(result["ai_models"], list)


@pytest.mark.anyio
async def test_detect_capabilities():
    caps = await detect_capabilities()
    assert isinstance(caps, dict)
    assert "gpu_available" in caps
    assert "ai_runtime" in caps
    assert "ai_models" in caps
