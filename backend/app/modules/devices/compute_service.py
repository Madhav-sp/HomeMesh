"""
HomeMesh Compute Scheduler — MRBLS (Multi-Objective Reliability-, Battery-, and Load-Aware Scheduling)

Selects the optimal edge device for a compute job using a composite utility score:
1. Device must be online and compute_enabled
2. Optional capability gates (GPU, AI runtime, minimum RAM)
3. Composite utility U(d):
   - CPU headroom score (0.40)
   - Memory headroom score (0.20)
   - Historical heartbeat reliability / churn score (0.25)
   - Energy / battery stability score (0.15, with low-battery penalty < 20% on battery)
"""

from datetime import datetime, timedelta, timezone
import json
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.devices.models import Device
from app.modules.devices.heartbeat_model import Heartbeat


# Allowed job types (whitelist for security)
ALLOWED_JOB_TYPES = {
    "ping",
    "system_info",
    "prime_count",
    "hash_calc",
    "python_script",
    "image_metadata",
    "image_hash",
    "image_resize",
    "file_hash",
    "file_size",
    "ai_inference",
}


def compute_device_utility(db: Session, device: Device, heartbeat: Heartbeat | None) -> dict:
    """Compute MRBLS multi-objective utility breakdown for a device."""
    cpu_pct = (
        float(heartbeat.cpu_percent)
        if heartbeat and heartbeat.cpu_percent is not None
        else 100.0
    )
    mem_pct = (
        float(heartbeat.memory_percent)
        if heartbeat and heartbeat.memory_percent is not None
        else 75.0
    )

    cpu_score = max(0.0, min(1.0, 1.0 - (cpu_pct / 100.0)))
    memory_score = max(0.0, min(1.0, 1.0 - (mem_pct / 100.0)))

    # Historical reliability over last 30 minutes (expected ~180 heartbeats at 10s interval, capped at 1.0)
    window_start = datetime.now(timezone.utc) - timedelta(minutes=30)
    recent_hb_count = db.scalar(
        select(func.count(Heartbeat.id)).where(
            Heartbeat.device_id == device.id,
            Heartbeat.created_at >= window_start,
        )
    ) or 0
    # At least 18 heartbeats (3 mins continuous) gives full reliability credit for demo responsiveness
    reliability_score = min(1.0, recent_hb_count / 18.0)

    # Energy / battery score: mains-powered or charging nodes get 1.0
    battery_pct = heartbeat.battery_percent if heartbeat else None
    is_charging = heartbeat.is_charging if heartbeat else None
    if battery_pct is None or is_charging is True:
        battery_score = 1.0
    else:
        battery_score = max(0.0, min(1.0, battery_pct / 100.0))
        if battery_pct < 20.0:
            battery_score *= 0.25  # Penalize draining low-battery phones

    utility = (
        0.40 * cpu_score
        + 0.20 * memory_score
        + 0.25 * reliability_score
        + 0.15 * battery_score
    )

    return {
        "device_id": str(device.id),
        "device_name": device.name,
        "os": device.os,
        "cpu_percent": round(cpu_pct, 1),
        "memory_percent": round(mem_pct, 1),
        "battery_percent": round(battery_pct, 1) if battery_pct is not None else None,
        "is_charging": is_charging,
        "recent_heartbeats": int(recent_hb_count),
        "cpu_score": round(cpu_score, 3),
        "memory_score": round(memory_score, 3),
        "reliability_score": round(reliability_score, 3),
        "battery_score": round(battery_score, 3),
        "utility_score": round(utility, 4),
    }


def rank_devices_mrbls(
    db: Session,
    owner_id: UUID,
    require_gpu: bool = False,
    require_ai: bool = False,
    minimum_memory_mb: int | None = None,
) -> list[tuple[Device, dict]]:
    """Return online compute-enabled devices ranked descending by MRBLS utility score."""
    devices = list(
        db.scalars(
            select(Device).where(
                Device.owner_id == owner_id,
                Device.status == "online",
                Device.compute_enabled == True,
            )
        )
    )

    ranked: list[tuple[Device, dict]] = []
    for device in devices:
        heartbeat = db.scalar(
            select(Heartbeat)
            .where(Heartbeat.device_id == device.id)
            .order_by(Heartbeat.created_at.desc())
            .limit(1)
        )

        if require_gpu and (not heartbeat or not heartbeat.gpu_available):
            continue
        if require_ai and (not heartbeat or not heartbeat.ai_runtime):
            continue
        if minimum_memory_mb and heartbeat and heartbeat.memory_total:
            if (heartbeat.memory_total / (1024 * 1024)) < minimum_memory_mb:
                continue

        breakdown = compute_device_utility(db, device, heartbeat)
        ranked.append((device, breakdown))

    ranked.sort(key=lambda item: item[1]["utility_score"], reverse=True)
    return ranked


def find_best_device(
    db: Session,
    owner_id: UUID,
    require_gpu: bool = False,
    require_ai: bool = False,
    minimum_memory_mb: int | None = None,
    strategy: str = "mrbls",
) -> Device | None:
    """
    Find the best available compute device for the owner.
    Supports 'mrbls' (default multi-objective) and 'greedy_cpu' (baseline for ablation).
    """
    ranked = rank_devices_mrbls(
        db=db,
        owner_id=owner_id,
        require_gpu=require_gpu,
        require_ai=require_ai,
        minimum_memory_mb=minimum_memory_mb,
    )
    if not ranked:
        return None

    if strategy == "greedy_cpu":
        ranked_cpu = sorted(ranked, key=lambda item: item[1]["cpu_percent"])
        return ranked_cpu[0][0]

    return ranked[0][0]


def get_ai_device_with_model(
    db: Session,
    owner_id: UUID,
    model_name: str,
) -> Device | None:
    """
    Find a device that has the requested AI model available.
    Falls back to any AI-capable device if the exact model is not found.
    """
    devices = list(
        db.scalars(
            select(Device)
            .where(
                Device.owner_id == owner_id,
                Device.status == "online",
                Device.compute_enabled == True,
            )
        )
    )

    exact_match = None
    fallback = None

    for device in devices:
        heartbeat = db.scalar(
            select(Heartbeat)
            .where(Heartbeat.device_id == device.id)
            .order_by(Heartbeat.created_at.desc())
            .limit(1)
        )

        if not heartbeat or not heartbeat.ai_runtime:
            continue

        # Try to find exact model match
        if heartbeat.ai_models:
            try:
                models = json.loads(heartbeat.ai_models)
                if model_name in models:
                    if exact_match is None:
                        exact_match = device
            except Exception:
                pass

        if fallback is None:
            fallback = device

    return exact_match or fallback
