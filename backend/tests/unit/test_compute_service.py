from unittest.mock import MagicMock, patch
import uuid
import json
import pytest

from app.modules.devices.compute_service import (
    ALLOWED_JOB_TYPES,
    find_best_device,
    get_ai_device_with_model,
)
from app.modules.devices.models import Device
from app.modules.devices.heartbeat_model import Heartbeat


def test_allowed_job_types():
    assert "ping" in ALLOWED_JOB_TYPES
    assert "system_info" in ALLOWED_JOB_TYPES
    assert "prime_count" in ALLOWED_JOB_TYPES
    assert "hash_calc" in ALLOWED_JOB_TYPES
    assert "python_script" in ALLOWED_JOB_TYPES
    assert "ai_inference" in ALLOWED_JOB_TYPES
    assert "arbitrary_eval" not in ALLOWED_JOB_TYPES


def test_find_best_device_no_devices():
    db = MagicMock()
    db.scalars.return_value = []
    owner_id = uuid.uuid4()

    result = find_best_device(db, owner_id)
    assert result is None


def test_find_best_device_selects_lowest_cpu():
    db = MagicMock()
    owner_id = uuid.uuid4()

    dev1 = Device(id=uuid.uuid4(), owner_id=owner_id, name="Device 1", status="online", compute_enabled=True)
    dev2 = Device(id=uuid.uuid4(), owner_id=owner_id, name="Device 2", status="online", compute_enabled=True)

    db.scalars.return_value = [dev1, dev2]

    hb1 = Heartbeat(device_id=dev1.id, cpu_percent=85.0)
    hb2 = Heartbeat(device_id=dev2.id, cpu_percent=15.0)

    # When query for device 1 heartbeat, return hb1; for dev2, return hb2
    def mock_scalar(query):
        # Return hb1 for first device, hb2 for second
        if str(dev1.id) in str(query):
            return hb1
        return hb2

    db.scalar.side_effect = [hb1, hb2]

    best = find_best_device(db, owner_id)
    assert best == dev2


def test_find_best_device_gpu_requirement():
    db = MagicMock()
    owner_id = uuid.uuid4()

    dev_cpu = Device(id=uuid.uuid4(), owner_id=owner_id, name="CPU Box", status="online", compute_enabled=True)
    dev_gpu = Device(id=uuid.uuid4(), owner_id=owner_id, name="GPU Box", status="online", compute_enabled=True)

    db.scalars.return_value = [dev_cpu, dev_gpu]

    hb_cpu = Heartbeat(device_id=dev_cpu.id, cpu_percent=5.0, gpu_available=False)
    hb_gpu = Heartbeat(device_id=dev_gpu.id, cpu_percent=50.0, gpu_available=True, gpu_name="RTX 4090")

    db.scalar.side_effect = [hb_cpu, hb_gpu]

    best = find_best_device(db, owner_id, require_gpu=True)
    assert best == dev_gpu


def test_find_best_device_ai_requirement():
    db = MagicMock()
    owner_id = uuid.uuid4()

    dev_no_ai = Device(id=uuid.uuid4(), owner_id=owner_id, name="Standard", status="online", compute_enabled=True)
    dev_ai = Device(id=uuid.uuid4(), owner_id=owner_id, name="AI Node", status="online", compute_enabled=True)

    db.scalars.return_value = [dev_no_ai, dev_ai]

    hb_no_ai = Heartbeat(device_id=dev_no_ai.id, cpu_percent=10.0, ai_runtime=None)
    hb_ai = Heartbeat(device_id=dev_ai.id, cpu_percent=40.0, ai_runtime="ollama", ai_models=json.dumps(["llama3"]))

    db.scalar.side_effect = [hb_no_ai, hb_ai]

    best = find_best_device(db, owner_id, require_ai=True)
    assert best == dev_ai


def test_get_ai_device_with_model():
    db = MagicMock()
    owner_id = uuid.uuid4()

    dev1 = Device(id=uuid.uuid4(), owner_id=owner_id, name="Node 1", status="online", compute_enabled=True)
    dev2 = Device(id=uuid.uuid4(), owner_id=owner_id, name="Node 2", status="online", compute_enabled=True)

    db.scalars.return_value = [dev1, dev2]

    hb1 = Heartbeat(device_id=dev1.id, ai_runtime="ollama", ai_models=json.dumps(["mistral"]))
    hb2 = Heartbeat(device_id=dev2.id, ai_runtime="ollama", ai_models=json.dumps(["llama3", "codellama"]))

    db.scalar.side_effect = [hb1, hb2]

    matched = get_ai_device_with_model(db, owner_id, model_name="llama3")
    assert matched == dev2
