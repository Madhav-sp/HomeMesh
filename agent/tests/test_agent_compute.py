import json
import pytest

from app.compute_executor import execute_compute_job, execute_ai_job


def test_compute_ping():
    status, result, error = execute_compute_job("ping", None)
    assert status == "completed"
    assert result.get("pong") is True
    assert error is None


def test_compute_system_info():
    status, result, error = execute_compute_job("system_info", None)
    assert status == "completed"
    assert "cpu_percent" in result
    assert "platform" in result
    assert error is None


def test_compute_prime_count():
    status, result, error = execute_compute_job(
        "prime_count",
        json.dumps({"n": 1000}),
    )
    assert status == "completed"
    assert result.get("prime_count") == 168
    assert "elapsed_ms" in result
    assert error is None


def test_compute_hash_calc():
    status, result, error = execute_compute_job(
        "hash_calc",
        json.dumps({"text": "HomeMesh", "algo": "sha256"}),
    )
    assert status == "completed"
    assert "hash" in result
    assert len(result["hash"]) == 64
    assert error is None


def test_compute_python_script_sandbox():
    script = "print('Hello from sandboxed HomeMesh worker!')"
    status, result, error = execute_compute_job(
        "python_script",
        json.dumps({"script": script}),
    )
    assert status == "completed"
    assert "Hello from sandboxed HomeMesh worker!" in result["stdout"]
    assert result["exit_code"] == 0
    assert error is None


def test_compute_python_script_error_handling():
    script = "raise ValueError('Custom test error')"
    status, result, error = execute_compute_job(
        "python_script",
        json.dumps({"script": script}),
    )
    assert status == "failed"
    assert result["exit_code"] != 0
    assert "ValueError" in result["stderr"]


def test_compute_missing_file_handling():
    status, result, error = execute_compute_job(
        "file_hash",
        json.dumps({"file_path": "/nonexistent/path/file.dat"}),
    )
    assert status == "failed"
    assert "File not found" in error


@pytest.mark.anyio
async def test_compute_ai_job_without_prompt():
    status, result, error = await execute_ai_job("ai_inference", json.dumps({}))
    assert status == "failed"
    assert "No prompt provided" in error
