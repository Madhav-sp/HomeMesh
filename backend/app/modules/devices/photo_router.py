"""
HomeMesh Photo Router

Provides:
- List all user photos (across all devices)
- Get photo details with replica info
- Download photo
- Delete photo
- Protect photo (create replica metadata)
- List replicas for a photo
"""

import os
import shutil
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security.dependencies import get_current_user
from app.infrastructure.database.dependencies import get_db
from app.modules.devices import repository
from app.modules.devices.photo_replica_model import PhotoReplica
from app.modules.devices.router import PHOTO_STORAGE_ROOT
from app.modules.users.models import User

router = APIRouter(
    prefix="/api/v1/photos",
    tags=["Photos"],
)


# =========================================================
# LIST ALL USER PHOTOS
# =========================================================

@router.get("")
def list_user_photos(
    device_id: UUID | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    results = repository.get_all_user_photos(
        db=db,
        owner_id=current_user.id,
        device_id=device_id,
    )

    response = []
    for photo, device in results:
        image_url = None
        if photo.storage_path:
            image_url = f"/api/v1/devices/{device.id}/photos/{photo.id}/image"

        # Check replicas
        replicas = list(
            db.scalars(
                select(PhotoReplica).where(
                    PhotoReplica.photo_id == photo.id
                )
            )
        )

        replica_info = []
        for replica in replicas:
            replica_device = repository.get_by_id(db=db, device_id=replica.device_id)
            replica_info.append(
                {
                    "id": replica.id,
                    "device_id": replica.device_id,
                    "device_name": replica_device.name if replica_device else "Unknown",
                    "device_status": replica_device.status if replica_device else "unknown",
                    "status": replica.status,
                }
            )

        response.append(
            {
                "id": photo.id,
                "device_id": device.id,
                "device_name": device.name,
                "file_name": photo.file_name,
                "file_path": photo.file_path,
                "file_size": photo.file_size,
                "mime_type": photo.mime_type,
                "modified_at": photo.modified_at,
                "created_at": photo.created_at,
                "uploaded": photo.storage_path is not None,
                "image_url": image_url,
                "protected": len(replicas) > 0,
                "replicas": replica_info,
            }
        )

    return response


# =========================================================
# GET PHOTO DETAILS
# =========================================================

@router.get("/{photo_id}")
def get_photo_details(
    photo_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = repository.get_photo_by_id(db=db, photo_id=photo_id)
    if photo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    device = repository.get_by_id(db=db, device_id=photo.device_id)
    if device is None or device.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    image_url = None
    if photo.storage_path:
        image_url = f"/api/v1/devices/{device.id}/photos/{photo.id}/image"

    # Get replicas
    replicas = list(
        db.scalars(
            select(PhotoReplica).where(PhotoReplica.photo_id == photo.id)
        )
    )

    replica_info = []
    for replica in replicas:
        replica_device = repository.get_by_id(db=db, device_id=replica.device_id)
        replica_info.append(
            {
                "id": replica.id,
                "device_id": replica.device_id,
                "device_name": replica_device.name if replica_device else "Unknown",
                "device_status": replica_device.status if replica_device else "unknown",
                "status": replica.status,
            }
        )

    return {
        "id": photo.id,
        "device_id": device.id,
        "device_name": device.name,
        "file_name": photo.file_name,
        "file_path": photo.file_path,
        "file_size": photo.file_size,
        "mime_type": photo.mime_type,
        "modified_at": photo.modified_at,
        "created_at": photo.created_at,
        "uploaded": photo.storage_path is not None,
        "image_url": image_url,
        "protected": len(replicas) > 0,
        "replicas": replica_info,
    }


# =========================================================
# PROTECT PHOTO — create replica record
# =========================================================

class ProtectPhotoRequest(BaseModel):
    # Which device the replica should be associated with
    # For MVP: we copy the file within backend storage
    replica_device_id: UUID


@router.post("/{photo_id}/protect")
def protect_photo(
    photo_id: UUID,
    data: ProtectPhotoRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = repository.get_photo_by_id(db=db, photo_id=photo_id)
    if photo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    primary_device = repository.get_by_id(db=db, device_id=photo.device_id)
    if primary_device is None or primary_device.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    if not photo.storage_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Photo has not been uploaded to backend yet. Cannot protect.",
        )

    replica_device = repository.get_by_id(db=db, device_id=data.replica_device_id)
    if replica_device is None or replica_device.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Replica device not found.",
        )

    if replica_device.id == primary_device.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Replica device must be different from primary device.",
        )

    # Check if replica already exists for this device
    existing_replica = db.scalar(
        select(PhotoReplica).where(
            PhotoReplica.photo_id == photo.id,
            PhotoReplica.device_id == replica_device.id,
        )
    )

    if existing_replica:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Replica already exists on this device.",
        )

    # Copy the physical file to a replica location
    source_path = os.path.join(PHOTO_STORAGE_ROOT, photo.storage_path)

    if not os.path.isfile(source_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo file not found on disk.",
        )

    import uuid
    replica_dir = os.path.join(
        PHOTO_STORAGE_ROOT,
        f"replicas",
        str(replica_device.id),
    )
    os.makedirs(replica_dir, exist_ok=True)

    ext = os.path.splitext(photo.file_name)[1].lower()
    replica_filename = str(uuid.uuid4()) + ext
    replica_path = os.path.join(replica_dir, replica_filename)

    shutil.copy2(source_path, replica_path)

    # Relative path for storage
    replica_storage_path = os.path.relpath(replica_path, PHOTO_STORAGE_ROOT)

    # Create replica record
    replica = PhotoReplica(
        photo_id=photo.id,
        device_id=replica_device.id,
        storage_path=replica_storage_path,
        status="available",
    )

    db.add(replica)
    db.commit()
    db.refresh(replica)

    return {
        "photo_id": photo.id,
        "replica_id": replica.id,
        "primary_device": primary_device.name,
        "replica_device": replica_device.name,
        "status": replica.status,
    }


# =========================================================
# DOWNLOAD PHOTO (with automatic replica fallback)
# =========================================================

@router.get("/{photo_id}/download")
def download_photo(
    photo_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = repository.get_photo_by_id(db=db, photo_id=photo_id)
    if photo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    device = repository.get_by_id(db=db, device_id=photo.device_id)
    if device is None or device.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    # Try primary location
    if photo.storage_path:
        file_path = os.path.join(PHOTO_STORAGE_ROOT, photo.storage_path)
        if os.path.isfile(file_path):
            return FileResponse(
                path=file_path,
                media_type=photo.mime_type or "application/octet-stream",
                filename=photo.file_name,
            )

    # Primary failed — try replicas (automatic recovery)
    replicas = list(
        db.scalars(
            select(PhotoReplica).where(
                PhotoReplica.photo_id == photo.id,
                PhotoReplica.status == "available",
            )
        )
    )

    for replica in replicas:
        if replica.storage_path:
            replica_path = os.path.join(PHOTO_STORAGE_ROOT, replica.storage_path)
            if os.path.isfile(replica_path):
                replica_device = repository.get_by_id(
                    db=db, device_id=replica.device_id
                )
                return FileResponse(
                    path=replica_path,
                    media_type=photo.mime_type or "application/octet-stream",
                    filename=photo.file_name,
                    headers={
                        "X-HomeMesh-Source": "replica",
                        "X-HomeMesh-Replica-Device": (
                            replica_device.name if replica_device else "unknown"
                        ),
                    },
                )

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Photo file not found. Primary and all replicas are unavailable.",
    )


# =========================================================
# DELETE PHOTO
# =========================================================

@router.delete("/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_photo_endpoint(
    photo_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    photo = repository.get_photo_by_id(db=db, photo_id=photo_id)
    if photo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    device = repository.get_by_id(db=db, device_id=photo.device_id)
    if device is None or device.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Photo not found.",
        )

    # Delete replicas files
    replicas = list(
        db.scalars(
            select(PhotoReplica).where(PhotoReplica.photo_id == photo.id)
        )
    )

    for replica in replicas:
        if replica.storage_path:
            replica_path = os.path.join(PHOTO_STORAGE_ROOT, replica.storage_path)
            if os.path.exists(replica_path):
                try:
                    os.remove(replica_path)
                except OSError:
                    pass

        db.delete(replica)

    # Delete primary file
    if photo.storage_path:
        file_path = os.path.join(PHOTO_STORAGE_ROOT, photo.storage_path)
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                pass

    repository.delete_photo(db=db, photo=photo)
