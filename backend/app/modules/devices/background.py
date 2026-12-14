import asyncio
from datetime import datetime, timezone

from sqlalchemy import select

from app.infrastructure.database.session import SessionLocal
from app.modules.devices.monitor import mark_stale_devices_offline


async def offline_monitor():
    """
    Background monitor that runs continuously:
    1. Marks devices offline if their heartbeat has gone stale
    2. Recovers compute jobs that were "running" but agent crashed
       (lease_expires_at passed without the agent completing or renewing)
    """
    while True:
        db = SessionLocal()

        try:
            # ----------------------------------------------------------
            # 1. Mark stale devices as offline
            # ----------------------------------------------------------
            count = mark_stale_devices_offline(db)

            if count:
                print(f"Marked {count} device(s) offline")

            # ----------------------------------------------------------
            # 2. Recover crashed compute jobs
            #
            # If a job is RUNNING but its lease_expires_at is in the
            # past, the agent likely crashed without completing it.
            # Reset it to QUEUED so another device or the same device
            # can retry.
            # ----------------------------------------------------------
            try:
                from app.modules.devices.compute_model import ComputeJob

                now = datetime.now(timezone.utc)

                stale_jobs = list(
                    db.scalars(
                        select(ComputeJob).where(
                            ComputeJob.status == "running",
                            ComputeJob.lease_expires_at < now,
                        )
                    )
                )

                for job in stale_jobs:
                    print(
                        f"Recovering stale compute job {job.id} "
                        f"(lease expired at {job.lease_expires_at})"
                    )
                    job.status = "queued"
                    job.started_at = None
                    job.execution_device_id = None
                    job.lease_expires_at = None

                if stale_jobs:
                    db.commit()
                    print(f"Recovered {len(stale_jobs)} stale compute job(s)")

            except Exception as job_exc:
                print(f"Job recovery error: {job_exc}")

        except Exception as exc:
            print(f"Background monitor error: {exc}")

        finally:
            db.close()

        await asyncio.sleep(30)