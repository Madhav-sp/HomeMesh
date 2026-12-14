import asyncio
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI

from app.api.router import api_router
from app.core.config.settings import settings
from app.core.logging.logger import logger
from app.modules.devices.background import offline_monitor
from app.modules.devices.router import router as devices_router
from app.modules.users.router import router as user_router
from app.modules.devices.transfer_router import router as transfer_router
from app.modules.devices.photo_router import router as photo_router
from app.modules.devices.compute_router import router as compute_router
from app.modules.devices.advanced_router import router as mesh_router

from app.infrastructure.database.base import Base
from app.infrastructure.database.session import engine, SessionLocal
from app.modules.devices.compute_model import ComputeJob
from app.modules.devices.ghost_model import GhostVaultFile, GhostShard  # noqa: F401
from app.modules.devices.photo_replica_model import PhotoReplica  # noqa: F401 — ensures table creation
from app.modules.devices.swarm_model import SwarmPipeline  # noqa: F401
from app.modules.devices.transfer_model import Transfer
from app.modules.devices.transfer_router import TRANSFER_STORAGE_ROOT, sync_transfer_to_gallery

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting HomeMesh API")
    try:
        Base.metadata.create_all(bind=engine)
        from sqlalchemy import text
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE heartbeats ADD COLUMN IF NOT EXISTS battery_percent DOUBLE PRECISION"))
            conn.execute(text("ALTER TABLE heartbeats ADD COLUMN IF NOT EXISTS is_charging BOOLEAN"))
    except Exception as exc:
        logger.warning(f"Could not auto-create tables: {exc}")

    try:
        import os
        with SessionLocal() as db:
            for transfer in db.query(Transfer).all():
                src = os.path.abspath(os.path.join(TRANSFER_STORAGE_ROOT, transfer.file_path))
                if src.startswith(TRANSFER_STORAGE_ROOT + os.sep):
                    sync_transfer_to_gallery(db=db, transfer=transfer, source_file_path=src)
    except Exception as exc:
        logger.warning(f"Could not backfill image transfers to gallery: {exc}")

    monitor_task = asyncio.create_task(
        offline_monitor()
    )

    try:
        yield
    finally:
        monitor_task.cancel()

        try:
            await monitor_task
        except asyncio.CancelledError:
            pass

        logger.info("Stopping HomeMesh API")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
)

extra_origins = [
    origin.strip()
    for origin in settings.cors_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost",
        "http://127.0.0.1",
        *extra_origins,
    ],
    allow_origin_regex=r"^https://[a-zA-Z0-9-]+\.trycloudflare\.com$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(api_router)
app.include_router(user_router)
app.include_router(devices_router)
app.include_router(transfer_router)
app.include_router(photo_router)
app.include_router(compute_router)
app.include_router(mesh_router)

@app.get("/", tags=["Root"])
async def root():
    return {
        "message": f"Welcome to {settings.app_name}"
    }


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok"}