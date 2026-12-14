import asyncio
import platform
import time

import psutil

from app.client import send_heartbeat, send_storage
from app.config import HEARTBEAT_INTERVAL
from app.capability_detector import detect_capabilities


# ---------------------------------------------------------
# STORAGE COLLECTION
# ---------------------------------------------------------

def collect_storage() -> list:
    storage = []

    for partition in psutil.disk_partitions(all=False):
        try:
            usage = psutil.disk_usage(
                partition.mountpoint
            )

            storage.append(
                {
                    "mount_point": partition.mountpoint,
                    "filesystem": partition.fstype,
                    "total_bytes": usage.total,
                    "used_bytes": usage.used,
                    "free_bytes": usage.free,
                    "usage_percent": usage.percent,
                }
            )

        except (PermissionError, OSError):
            continue

    return storage


# ---------------------------------------------------------
# METRIC COLLECTION (synchronous part)
# ---------------------------------------------------------

def collect_base_metrics() -> dict:
    memory = psutil.virtual_memory()

    try:
        disk = psutil.disk_usage("/")
    except OSError:
        try:
            disk = psutil.disk_usage("C:\\")
        except OSError:
            disk = None

    cpu_frequency = psutil.cpu_freq()

    return {
        # CPU
        "cpu_percent": psutil.cpu_percent(
            interval=1
        ),
        "cpu_cores": psutil.cpu_count(
            logical=False
        ),
        "cpu_threads": psutil.cpu_count(
            logical=True
        ),
        "cpu_frequency_mhz": (
            cpu_frequency.current
            if cpu_frequency
            else None
        ),

        # Memory
        "memory_percent": memory.percent,
        "memory_used": memory.used,
        "memory_total": memory.total,

        # Overall disk
        "disk_percent": disk.percent if disk else None,
        "disk_used": disk.used if disk else None,
        "disk_total": disk.total if disk else None,

        # System
        "hostname": platform.node(),
        "platform": platform.platform(),
        "uptime_seconds": int(
            time.time() - psutil.boot_time()
        ),

        # Storage partitions
        "storage": collect_storage(),
    }


# ---------------------------------------------------------
# HEARTBEAT LOOP
# ---------------------------------------------------------

async def heartbeat_loop(
    device_id: str,
    device_token: str,
):
    print("HomeMesh Agent started")

    # Detect capabilities once at startup (avoid detection every heartbeat)
    # but refresh periodically in case things change (e.g., Ollama starts up)
    capabilities_cache: dict = {}
    capabilities_refresh_interval = 5  # refresh every 5 heartbeats
    capabilities_tick = 0

    while True:
        try:
            # Refresh capabilities periodically
            if capabilities_tick % capabilities_refresh_interval == 0:
                try:
                    capabilities_cache = await detect_capabilities()
                    print(
                        f"GPU: {capabilities_cache.get('gpu_name', 'None')} | "
                        f"AI: {capabilities_cache.get('ai_runtime', 'None')} | "
                        f"Models: {capabilities_cache.get('ai_models', [])}"
                    )
                except Exception as cap_exc:
                    print(f"Capability detection error: {cap_exc}")

            capabilities_tick += 1

            # Collect current metrics
            metrics = collect_base_metrics()

            # Merge capabilities into heartbeat payload
            metrics.update(capabilities_cache)

            print("\nSending heartbeat...")

            print(
                f"CPU: {metrics['cpu_percent']}%"
            )

            print(
                f"Memory: {metrics['memory_percent']}%"
            )

            print(
                f"Disk: {metrics.get('disk_percent', 'N/A')}%"
            )

            print(
                f"CPU cores: {metrics['cpu_cores']}"
            )

            print(
                f"CPU threads: {metrics['cpu_threads']}"
            )

            print(
                f"CPU frequency: "
                f"{metrics['cpu_frequency_mhz']} MHz"
            )

            print(
                f"Uptime: "
                f"{metrics['uptime_seconds']} seconds"
            )

            # -------------------------------------------------
            # SEND HEARTBEAT
            # -------------------------------------------------

            response = await send_heartbeat(
                device_id=device_id,
                device_token=device_token,
                payload=metrics,
            )

            print(
                f"Device status: "
                f"{response['status']}"
            )

            print(
                f"Last seen: "
                f"{response['last_seen']}"
            )

            # -------------------------------------------------
            # SEND STORAGE
            # -------------------------------------------------

            storage = metrics.get(
                "storage",
                []
            )

            if storage:
                storage_response = await send_storage(
                    device_id=device_id,
                    device_token=device_token,
                    storage=storage,
                )

                print(
                    "Storage partitions: "
                    f"{storage_response['partitions']}"
                )

                for partition in storage:
                    print(
                        f"  {partition['mount_point']} "
                        f"-> "
                        f"{partition['usage_percent']}%"
                    )

            else:
                print(
                    "No storage partitions detected."
                )

        except Exception as exc:
            print(
                f"Heartbeat failed: {exc}"
            )

        await asyncio.sleep(
            HEARTBEAT_INTERVAL
        )