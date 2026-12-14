"""
HomeMesh Compute Router

Handles:
- Creating compute jobs (user-facing)
- Listing/getting compute jobs
- Auto-scheduling if no target device specified
- Pending job polling by agents
- Job claiming and completion by agents
- Compute pool summary
- Batch job creation
"""

import json
from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security.dependencies import get_current_user
from app.core.security.device_auth import get_current_device
from app.infrastructure.database.dependencies import get_db
from app.modules.devices import repository
from app.modules.devices.compute_model import ComputeJob
from app.modules.devices.compute_service import (
    ALLOWED_JOB_TYPES,
    find_best_device,
    get_ai_device_with_model,
)
from app.modules.devices.heartbeat_model import Heartbeat
from app.modules.devices.models import Device
from app.modules.users.models import User

router = APIRouter(
    prefix="/api/v1/compute",
    tags=["Compute"],
)


# =========================================================
# REQUEST / RESPONSE SCHEMAS
# =========================================================

class CreateComputeJobRequest(BaseModel):
    # Optional — if omitted, scheduler picks the best device
    target_device_id: UUID | None = None

    job_type: str

    payload: dict | str | None = None

    # Scheduling requirements
    require_gpu: bool = False
    require_ai: bool = False


class CompleteComputeJobRequest(BaseModel):
    status: str
    result: dict | str | None = None
    error_message: str | None = None


class BatchJobRequest(BaseModel):
    job_type: str
    payload: dict | str | None = None
    # If provided, only use these devices (in order of preference)
    device_ids: list[UUID] | None = None
    # Number of jobs to create
    count: int = 1


# =========================================================
# HELPER: build job dict response
# =========================================================

def _job_dict(job: ComputeJob, device: Device | None, exec_device: Device | None = None) -> dict:
    payload = job.payload
    try:
        if payload:
            parsed = json.loads(payload)
            # Redact script source for ai_inference privacy
            if job.job_type == "ai_inference" and isinstance(parsed, dict):
                pass  # keep prompt in result; payload is fine
    except Exception:
        pass

    result = job.result
    try:
        if result:
            result = json.loads(result)
    except Exception:
        pass

    return {
        "id": job.id,
        "target_device_id": job.target_device_id,
        "target_device_name": device.name if device else None,
        "execution_device_id": job.execution_device_id,
        "execution_device_name": exec_device.name if exec_device else None,
        "job_type": job.job_type,
        "payload": payload,
        "status": job.status,
        "result": result,
        "error_message": job.error_message,
        "created_at": job.created_at,
        "started_at": job.started_at,
        "completed_at": job.completed_at,
    }


# =========================================================
# CREATE COMPUTE JOB (USER)
# =========================================================

@router.post("/jobs")
def create_compute_job(
    data: CreateComputeJobRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # ----------------------------------------------------------
    # Security: only allow whitelisted job types
    # ----------------------------------------------------------
    if data.job_type not in ALLOWED_JOB_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Job type '{data.job_type}' is not allowed. "
                   f"Allowed types: {sorted(ALLOWED_JOB_TYPES)}",
        )

    # ----------------------------------------------------------
    # Resolve target device
    # ----------------------------------------------------------
    target_device: Device | None = None

    if data.target_device_id:
        # User specified a device
        target_device = repository.get_by_id(
            db=db, device_id=data.target_device_id
        )

        if target_device is None or target_device.owner_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Target device not found.",
            )

        if target_device.status != "online":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Target device is not online.",
            )
    else:
        # Auto-schedule: find best device
        if data.job_type == "ai_inference":
            # For AI jobs, try to find a device with the right model
            payload_dict = {}
            if data.payload:
                try:
                    payload_dict = (
                        json.loads(data.payload)
                        if isinstance(data.payload, str)
                        else data.payload
                    )
                except Exception:
                    pass

            model = payload_dict.get("model", "")
            target_device = get_ai_device_with_model(
                db=db,
                owner_id=current_user.id,
                model_name=model,
            )
        else:
            target_device = find_best_device(
                db=db,
                owner_id=current_user.id,
                require_gpu=data.require_gpu,
                require_ai=data.require_ai,
            )

        if target_device is None:
            if data.job_type == "ai_inference" or data.require_ai:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="No device with an active AI runtime was found. Start Ollama on your device, or select your device manually in the 'Target Device' dropdown.",
                )
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="No suitable online device found. "
                       "Ensure at least one device is online and compute-enabled.",
            )

    # ----------------------------------------------------------
    # Serialize payload
    # ----------------------------------------------------------
    payload_str = (
        json.dumps(data.payload)
        if isinstance(data.payload, dict)
        else data.payload
    )

    # ----------------------------------------------------------
    # Create job
    # ----------------------------------------------------------
    job = ComputeJob(
        owner_id=current_user.id,
        target_device_id=target_device.id,
        job_type=data.job_type,
        payload=payload_str,
        status="queued",
    )

    db.add(job)
    db.commit()
    db.refresh(job)

    return _job_dict(job, target_device)


# =========================================================
# BATCH CREATE COMPUTE JOBS (USER)
# =========================================================

@router.post("/jobs/batch")
def create_batch_compute_jobs(
    data: BatchJobRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if data.job_type not in ALLOWED_JOB_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Job type '{data.job_type}' is not allowed.",
        )

    if data.count < 1 or data.count > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="count must be between 1 and 100.",
        )

    # Get online devices
    if data.device_ids:
        devices = [
            repository.get_by_id(db=db, device_id=did)
            for did in data.device_ids
        ]
        devices = [
            d for d in devices
            if d and d.owner_id == current_user.id and d.status == "online"
        ]
    else:
        devices = list(
            db.scalars(
                select(Device).where(
                    Device.owner_id == current_user.id,
                    Device.status == "online",
                    Device.compute_enabled == True,
                )
            )
        )

    if not devices:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No online devices available for batch job.",
        )

    payload_str = (
        json.dumps(data.payload)
        if isinstance(data.payload, dict)
        else data.payload
    )

    jobs_created = []
    for i in range(data.count):
        device = devices[i % len(devices)]

        job = ComputeJob(
            owner_id=current_user.id,
            target_device_id=device.id,
            job_type=data.job_type,
            payload=payload_str,
            status="queued",
        )

        db.add(job)
        jobs_created.append((job, device))

    db.commit()

    for job, _ in jobs_created:
        db.refresh(job)

    return {
        "jobs_created": len(jobs_created),
        "jobs": [
            {
                "id": job.id,
                "target_device_id": device.id,
                "target_device_name": device.name,
                "job_type": job.job_type,
                "status": job.status,
            }
            for job, device in jobs_created
        ],
    }


# =========================================================
# LIST COMPUTE JOBS (USER)
# =========================================================

@router.get("/jobs")
def list_compute_jobs(
    device_id: UUID | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        select(ComputeJob, Device)
        .join(Device, ComputeJob.target_device_id == Device.id)
        .where(ComputeJob.owner_id == current_user.id)
    )

    if device_id:
        query = query.where(ComputeJob.target_device_id == device_id)

    query = query.order_by(ComputeJob.created_at.desc()).limit(200)
    results = db.execute(query).tuples().all()

    response = []
    for job, device in results:
        exec_device = None
        if job.execution_device_id:
            exec_device = repository.get_by_id(
                db=db, device_id=job.execution_device_id
            )
        response.append(_job_dict(job, device, exec_device))

    return response


# =========================================================
# GET PENDING JOBS (AGENT)
# Must be defined BEFORE /jobs/{job_id} to avoid matching "pending" as job_id
# =========================================================

@router.get("/jobs/pending")
def get_pending_jobs(
    current_device: Device = Depends(get_current_device),
    db: Session = Depends(get_db),
):
    jobs = list(
        db.scalars(
            select(ComputeJob)
            .where(
                ComputeJob.target_device_id == current_device.id,
                ComputeJob.status.in_(["queued", "pending"]),
            )
            .order_by(ComputeJob.created_at.asc())
        )
    )

    return [
        {
            "id": job.id,
            "job_type": job.job_type,
            "payload": job.payload,
            "created_at": job.created_at,
        }
        for job in jobs
    ]


# =========================================================
# GET SINGLE JOB (USER)
# =========================================================

@router.get("/jobs/{job_id}")
def get_compute_job(
    job_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.scalar(select(ComputeJob).where(ComputeJob.id == job_id))

    if job is None or job.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Compute job not found.",
        )

    device = None
    if job.target_device_id:
        device = repository.get_by_id(db=db, device_id=job.target_device_id)

    exec_device = None
    if job.execution_device_id:
        exec_device = repository.get_by_id(
            db=db, device_id=job.execution_device_id
        )

    return _job_dict(job, device, exec_device)


# =========================================================
# CANCEL JOB (USER)
# =========================================================

@router.post("/jobs/{job_id}/cancel")
def cancel_compute_job(
    job_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.scalar(select(ComputeJob).where(ComputeJob.id == job_id))

    if job is None or job.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Compute job not found.",
        )

    if job.status in ("completed", "failed"):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Job has already finished.",
        )

    job.status = "cancelled"
    job.completed_at = datetime.now(timezone.utc)
    db.commit()

    return {"id": job.id, "status": job.status}


# =========================================================
# COMPUTE POOL SUMMARY (USER)
# =========================================================

@router.get("/pool")
def get_compute_pool(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns a summary of the user's compute pool:
    - All devices with capabilities
    - Pool totals
    """
    devices = list(
        db.scalars(
            select(Device).where(Device.owner_id == current_user.id)
        )
    )

    pool_devices = []
    total_cpu_cores = 0
    gpu_device_count = 0
    ai_device_count = 0
    online_count = 0

    for device in devices:
        heartbeat = db.scalar(
            select(Heartbeat)
            .where(Heartbeat.device_id == device.id)
            .order_by(Heartbeat.created_at.desc())
            .limit(1)
        )

        ai_models = []
        if heartbeat and heartbeat.ai_models:
            try:
                ai_models = json.loads(heartbeat.ai_models)
            except Exception:
                ai_models = []

        is_online = device.status == "online"
        if is_online:
            online_count += 1

        cpu_cores = heartbeat.cpu_cores if heartbeat else None
        if cpu_cores:
            total_cpu_cores += cpu_cores

        gpu_available = bool(heartbeat and heartbeat.gpu_available) if heartbeat else False
        if gpu_available and is_online:
            gpu_device_count += 1

        ai_available = bool(heartbeat and heartbeat.ai_runtime) if heartbeat else False
        if ai_available and is_online:
            ai_device_count += 1

        pool_devices.append(
            {
                "id": device.id,
                "name": device.name,
                "status": device.status,
                "compute_enabled": device.compute_enabled,
                "server_enabled": device.server_enabled,
                "cpu_percent": heartbeat.cpu_percent if heartbeat else None,
                "cpu_cores": cpu_cores,
                "memory_percent": heartbeat.memory_percent if heartbeat else None,
                "memory_total": heartbeat.memory_total if heartbeat else None,
                "gpu_available": gpu_available,
                "gpu_name": heartbeat.gpu_name if heartbeat else None,
                "gpu_memory_mb": heartbeat.gpu_memory_mb if heartbeat else None,
                "ai_runtime": heartbeat.ai_runtime if heartbeat else None,
                "ai_models": ai_models,
            }
        )

    # Count active (running/queued) jobs
    active_jobs = db.scalar(
        select(ComputeJob)
        .where(
            ComputeJob.owner_id == current_user.id,
            ComputeJob.status.in_(["queued", "running"]),
        )
    )
    active_job_count = db.execute(
        select(ComputeJob.id).where(
            ComputeJob.owner_id == current_user.id,
            ComputeJob.status.in_(["queued", "running"]),
        )
    ).scalars().all()

    return {
        "total_devices": len(devices),
        "online_devices": online_count,
        "gpu_devices": gpu_device_count,
        "ai_devices": ai_device_count,
        "total_cpu_cores": total_cpu_cores,
        "active_jobs": len(active_job_count),
        "devices": pool_devices,
    }


# =========================================================
# CLAIM JOB (AGENT)
# =========================================================

@router.post("/jobs/{job_id}/claim")
def claim_job(
    job_id: UUID,
    current_device: Device = Depends(get_current_device),
    db: Session = Depends(get_db),
):
    job = db.scalar(
        select(ComputeJob).where(ComputeJob.id == job_id)
    )

    if job is None or job.target_device_id != current_device.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Compute job not found.",
        )

    if job.status not in ("queued", "pending"):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Job is in status '{job.status}', cannot claim.",
        )

    now = datetime.now(timezone.utc)
    job.status = "running"
    job.started_at = now
    job.execution_device_id = current_device.id
    # Set lease: agent must update within 2 minutes
    job.lease_expires_at = now + timedelta(minutes=2)
    db.commit()

    return {"id": job.id, "status": job.status}


# =========================================================
# RENEW LEASE (AGENT — for long-running jobs)
# =========================================================

@router.post("/jobs/{job_id}/heartbeat")
def renew_job_lease(
    job_id: UUID,
    current_device: Device = Depends(get_current_device),
    db: Session = Depends(get_db),
):
    job = db.scalar(
        select(ComputeJob).where(ComputeJob.id == job_id)
    )

    if job is None or job.target_device_id != current_device.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Compute job not found.",
        )

    now = datetime.now(timezone.utc)
    job.lease_expires_at = now + timedelta(minutes=2)
    db.commit()

    return {"id": job.id, "lease_expires_at": job.lease_expires_at}


# =========================================================
# COMPLETE JOB (AGENT)
# =========================================================

@router.post("/jobs/{job_id}/complete")
def complete_job(
    job_id: UUID,
    data: CompleteComputeJobRequest,
    current_device: Device = Depends(get_current_device),
    db: Session = Depends(get_db),
):
    job = db.scalar(
        select(ComputeJob).where(ComputeJob.id == job_id)
    )

    if job is None or job.target_device_id != current_device.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Compute job not found.",
        )

    allowed_final = {"completed", "failed"}
    if data.status not in allowed_final:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Final status must be one of: {allowed_final}",
        )

    result_str = (
        json.dumps(data.result)
        if isinstance(data.result, dict)
        else data.result
    )

    job.status = data.status
    job.result = result_str
    job.error_message = data.error_message
    job.completed_at = datetime.now(timezone.utc)
    job.lease_expires_at = None
    db.commit()

    return {"id": job.id, "status": job.status}
