import uuid
from datetime import datetime

from sqlalchemy import BigInteger, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base


class Heartbeat(Base):
    __tablename__ = "heartbeats"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    device_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("devices.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    cpu_percent: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    memory_percent: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    memory_used: Mapped[int | None] = mapped_column(
        BigInteger,
        nullable=True,
    )

    memory_total: Mapped[int | None] = mapped_column(
        BigInteger,
        nullable=True,
    )

    disk_percent: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    disk_used: Mapped[int | None] = mapped_column(
        BigInteger,
        nullable=True,
    )

    disk_total: Mapped[int | None] = mapped_column(
        BigInteger,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    cpu_cores: Mapped[int | None] = mapped_column(
    Integer,
    nullable=True,
    )

    cpu_threads: Mapped[int | None] = mapped_column(
    Integer,
    nullable=True,
    )

    cpu_frequency_mhz: Mapped[float | None] = mapped_column(
    Float,
    nullable=True,
    )

    uptime_seconds: Mapped[int | None] = mapped_column(
    BigInteger,
    nullable=True,
    )

    # GPU information
    gpu_available: Mapped[bool | None] = mapped_column(
        nullable=True,
    )

    gpu_name: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    gpu_memory_mb: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    # AI Runtime (e.g. "ollama", "llama.cpp", None)
    ai_runtime: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    # JSON list of available model names
    ai_models: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    # Energy / Battery telemetry (mobile & laptop edge nodes)
    battery_percent: Mapped[float | None] = mapped_column(
        Float,
        nullable=True,
    )

    is_charging: Mapped[bool | None] = mapped_column(
        nullable=True,
    )