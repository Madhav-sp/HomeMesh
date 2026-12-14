import json
import uuid
from datetime import datetime, timezone
import pytest

from sqlalchemy import select
from app.infrastructure.database.session import SessionLocal
from app.modules.users.models import User
from app.modules.devices.models import Device
from app.modules.devices.heartbeat_model import Heartbeat
from app.modules.devices.compute_model import ComputeJob
from app.modules.devices.photo_replica_model import PhotoReplica
from app.modules.devices.photo_model import DevicePhoto
from app.modules.devices.compute_service import find_best_device


def test_compute_job_lifecycle():
    db = SessionLocal()
    user = None
    device = None
    job = None

    try:
        # Create test user
        user = User(
            id=uuid.uuid4(),
            email=f"compute-test-{uuid.uuid4()}@example.com",
            password_hash="fake_hash",
            is_active=True,
        )
        db.add(user)
        db.flush()

        # Create test device
        device = Device(
            id=uuid.uuid4(),
            owner_id=user.id,
            name="Worker Node 1",
            hostname="worker-node-1",
            status="online",
            compute_enabled=True,
            server_enabled=True,
        )
        db.add(device)
        db.flush()

        # Add heartbeat with GPU and AI
        hb = Heartbeat(
            id=uuid.uuid4(),
            device_id=device.id,
            cpu_percent=12.5,
            memory_percent=34.0,
            gpu_available=True,
            gpu_name="NVIDIA GeForce RTX 4080",
            gpu_memory_mb=16384,
            ai_runtime="ollama",
            ai_models=json.dumps(["llama3", "mistral"]),
        )
        db.add(hb)
        db.flush()

        # Test scheduler finds this device
        best = find_best_device(db, user.id, require_gpu=True, require_ai=True)
        assert best is not None
        assert best.id == device.id

        # 1. Create a compute job (queued)
        job = ComputeJob(
            id=uuid.uuid4(),
            owner_id=user.id,
            target_device_id=device.id,
            job_type="prime_count",
            payload=json.dumps({"n": 50000}),
            status="queued",
        )
        db.add(job)
        db.commit()

        # 2. Query pending jobs for device
        pending_jobs = list(
            db.scalars(
                select(ComputeJob).where(
                    ComputeJob.target_device_id == device.id,
                    ComputeJob.status == "queued",
                )
            )
        )
        assert len(pending_jobs) == 1
        assert pending_jobs[0].id == job.id

        # 3. Simulate claim
        job.status = "running"
        job.started_at = datetime.now(timezone.utc)
        job.execution_device_id = device.id
        db.commit()

        # Verify running status
        refreshed_job = db.scalar(select(ComputeJob).where(ComputeJob.id == job.id))
        assert refreshed_job.status == "running"
        assert refreshed_job.execution_device_id == device.id

        # 4. Simulate complete
        job.status = "completed"
        job.completed_at = datetime.now(timezone.utc)
        job.result = json.dumps({"prime_count": 5133, "elapsed_ms": 12.4})
        db.commit()

        # Verify completed status and result
        final_job = db.scalar(select(ComputeJob).where(ComputeJob.id == job.id))
        assert final_job.status == "completed"
        parsed_result = json.loads(final_job.result)
        assert parsed_result["prime_count"] == 5133

    finally:
        # Cleanup
        if job:
            db.execute(ComputeJob.__table__.delete().where(ComputeJob.id == job.id))
        if device:
            db.execute(Heartbeat.__table__.delete().where(Heartbeat.device_id == device.id))
            db.execute(Device.__table__.delete().where(Device.id == device.id))
        if user:
            db.execute(User.__table__.delete().where(User.id == user.id))
        db.commit()
        db.close()


def test_photo_replica_storage_and_query():
    db = SessionLocal()
    user = None
    device1 = None
    device2 = None
    replica = None

    try:
        user = User(
            id=uuid.uuid4(),
            email=f"replica-test-{uuid.uuid4()}@example.com",
            password_hash="fake_hash",
            is_active=True,
        )
        db.add(user)
        db.flush()

        device1 = Device(
            id=uuid.uuid4(),
            owner_id=user.id,
            name="Primary Device",
            hostname="primary-host",
            status="online",
        )
        device2 = Device(
            id=uuid.uuid4(),
            owner_id=user.id,
            name="Backup Device",
            hostname="backup-host",
            status="online",
        )
        db.add_all([device1, device2])
        db.flush()

        # Create a photo record first
        photo = DevicePhoto(
            id=uuid.uuid4(),
            device_id=device1.id,
            file_name="vacation.jpg",
            file_path="/home/user/Pictures/vacation.jpg",
            file_size=1024000,
            mime_type="image/jpeg",
        )
        db.add(photo)
        db.flush()

        # Create a replica record
        replica = PhotoReplica(
            id=uuid.uuid4(),
            photo_id=photo.id,
            device_id=device2.id,
            storage_path="replicas/backup_node/sample.jpg",
            status="available",
        )
        db.add(replica)
        db.commit()

        # Query replica
        stored_replica = db.scalar(select(PhotoReplica).where(PhotoReplica.photo_id == photo.id))
        assert stored_replica is not None
        assert stored_replica.device_id == device2.id
        assert stored_replica.status == "available"
        assert stored_replica.storage_path == "replicas/backup_node/sample.jpg"

    finally:
        if replica:
            db.execute(PhotoReplica.__table__.delete().where(PhotoReplica.id == replica.id))
        if photo:
            db.execute(DevicePhoto.__table__.delete().where(DevicePhoto.id == photo.id))
        if device1:
            db.execute(Device.__table__.delete().where(Device.id == device1.id))
        if device2:
            db.execute(Device.__table__.delete().where(Device.id == device2.id))
        if user:
            db.execute(User.__table__.delete().where(User.id == user.id))
        db.commit()
        db.close()
