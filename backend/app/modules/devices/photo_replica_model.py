from __future__ import annotations
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.infrastructure.database.base import Base
from app.modules.devices.photo_model import DevicePhoto  # noqa: F401


class PhotoReplica(Base):
    """
    Tracks replica copies of a photo stored on a device.

    When a photo is "protected", the primary copy lives on the
    originating device.  One or more replicas can be created
    on other devices for redundancy.

    The recovery mechanism uses this table to find alternate
    locations when the primary device is offline.
    """

    __tablename__ = "photo_replicas"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    # The photo being replicated
    photo_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("device_photos.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Which device holds this replica
    device_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("devices.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Where the file is stored on the backend for this replica
    storage_path: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )

    # Status: "pending", "available", "failed"
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="available",
        server_default="available",
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
