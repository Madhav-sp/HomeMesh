"""add expansion fields and replicas

Revision ID: add_expansion_fields
Revises: add_compute_jobs
Create Date: 2026-09-30

"""
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "add_expansion_fields"
down_revision = "add_compute_jobs"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. Update heartbeats table with GPU & AI capability columns
    op.add_column("heartbeats", sa.Column("gpu_available", sa.Boolean(), nullable=True))
    op.add_column("heartbeats", sa.Column("gpu_name", sa.String(length=200), nullable=True))
    op.add_column("heartbeats", sa.Column("gpu_memory_mb", sa.Integer(), nullable=True))
    op.add_column("heartbeats", sa.Column("ai_runtime", sa.String(length=50), nullable=True))
    op.add_column("heartbeats", sa.Column("ai_models", sa.Text(), nullable=True))

    # 2. Update devices table with compute_enabled and server_enabled flags
    op.add_column("devices", sa.Column("compute_enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False))
    op.add_column("devices", sa.Column("server_enabled", sa.Boolean(), server_default=sa.text("true"), nullable=False))

    # 3. Update compute_jobs table
    op.alter_column("compute_jobs", "target_device_id", existing_type=postgresql.UUID(as_uuid=True), nullable=True)
    op.add_column("compute_jobs", sa.Column("execution_device_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("devices.id", ondelete="SET NULL"), nullable=True))
    op.add_column("compute_jobs", sa.Column("lease_expires_at", sa.DateTime(timezone=True), nullable=True))
    op.create_index(op.f("ix_compute_jobs_execution_device_id"), "compute_jobs", ["execution_device_id"], unique=False)

    # 4. Create photo_replicas table
    op.create_table(
        "photo_replicas",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("photo_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("device_photos.id", ondelete="CASCADE"), nullable=False),
        sa.Column("device_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("devices.id", ondelete="CASCADE"), nullable=False),
        sa.Column("storage_path", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="available"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index(op.f("ix_photo_replicas_photo_id"), "photo_replicas", ["photo_id"], unique=False)
    op.create_index(op.f("ix_photo_replicas_device_id"), "photo_replicas", ["device_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_photo_replicas_device_id"), table_name="photo_replicas")
    op.drop_index(op.f("ix_photo_replicas_photo_id"), table_name="photo_replicas")
    op.drop_table("photo_replicas")

    op.drop_index(op.f("ix_compute_jobs_execution_device_id"), table_name="compute_jobs")
    op.drop_column("compute_jobs", "lease_expires_at")
    op.drop_column("compute_jobs", "execution_device_id")
    op.alter_column("compute_jobs", "target_device_id", existing_type=postgresql.UUID(as_uuid=True), nullable=False)

    op.drop_column("devices", "server_enabled")
    op.drop_column("devices", "compute_enabled")

    op.drop_column("heartbeats", "ai_models")
    op.drop_column("heartbeats", "ai_runtime")
    op.drop_column("heartbeats", "gpu_memory_mb")
    op.drop_column("heartbeats", "gpu_name")
    op.drop_column("heartbeats", "gpu_available")
