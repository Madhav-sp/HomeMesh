import json
import uuid
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.infrastructure.database.session import SessionLocal
from app.modules.users.models import User
from app.modules.devices.models import Device
from app.modules.devices.heartbeat_model import Heartbeat
from app.modules.devices.compute_model import ComputeJob
from app.core.security.dependencies import get_current_user


def test_compute_endpoints_with_testclient():
    db = SessionLocal()
    user = None
    device = None

    try:
        # Create test user
        user = User(
            id=uuid.uuid4(),
            email=f"endpoint-test-{uuid.uuid4()}@example.com",
            password_hash="fake_hash",
            is_active=True,
        )
        db.add(user)
        db.flush()

        # Create test online compute device
        device = Device(
            id=uuid.uuid4(),
            owner_id=user.id,
            name="Endpoint Test Node",
            hostname="test-node",
            status="online",
            compute_enabled=True,
            server_enabled=True,
        )
        db.add(device)
        db.flush()

        hb = Heartbeat(
            id=uuid.uuid4(),
            device_id=device.id,
            cpu_percent=25.0,
            memory_percent=50.0,
            gpu_available=True,
            gpu_name="Test GPU 4090",
            gpu_memory_mb=24000,
            ai_runtime="ollama",
            ai_models=json.dumps(["llama3"]),
        )
        db.add(hb)
        db.commit()

        # Override user dependency
        app.dependency_overrides[get_current_user] = lambda: user

        client = TestClient(app)

        # 1. Test get compute pool
        pool_res = client.get("/api/v1/compute/pool")
        assert pool_res.status_code == 200
        pool_data = pool_res.json()
        assert pool_data["online_devices"] >= 1
        assert pool_data["gpu_devices"] >= 1
        assert pool_data["ai_devices"] >= 1

        # 2. Test create compute job with invalid type (should be rejected)
        invalid_res = client.post(
            "/api/v1/compute/jobs",
            json={
                "job_type": "arbitrary_malicious_code",
                "payload": "rm -rf /",
            },
        )
        assert invalid_res.status_code == 400

        # 3. Test create compute job with valid auto-scheduled type
        create_res = client.post(
            "/api/v1/compute/jobs",
            json={
                "job_type": "prime_count",
                "payload": {"n": 1000},
                "require_gpu": True,
            },
        )
        assert create_res.status_code == 200
        created_job = create_res.json()
        assert created_job["status"] == "queued"
        assert created_job["target_device_id"] == str(device.id)

        job_id = created_job["id"]

        # 4. Test list compute jobs
        list_res = client.get("/api/v1/compute/jobs")
        assert list_res.status_code == 200
        jobs_list = list_res.json()
        assert any(j["id"] == job_id for j in jobs_list)

        # 5. Test get single job
        get_res = client.get(f"/api/v1/compute/jobs/{job_id}")
        assert get_res.status_code == 200
        assert get_res.json()["id"] == job_id

        # 6. Test cancel job
        cancel_res = client.post(f"/api/v1/compute/jobs/{job_id}/cancel")
        assert cancel_res.status_code == 200
        assert cancel_res.json()["status"] == "cancelled"

    finally:
        app.dependency_overrides.clear()
        if device:
            db.execute(ComputeJob.__table__.delete().where(ComputeJob.owner_id == user.id))
            db.execute(Heartbeat.__table__.delete().where(Heartbeat.device_id == device.id))
            db.execute(Device.__table__.delete().where(Device.id == device.id))
        if user:
            db.execute(User.__table__.delete().where(User.id == user.id))
        db.commit()
        db.close()
