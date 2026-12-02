"""Private storage helpers for manually uploaded payment proofs.

Files are never served through Django's public ``MEDIA_URL``. Every read goes
through a permission-checked view. The storage backend is pluggable: local
development keeps files on disk, while production can use any S3-compatible
object store (Cloudflare R2, Supabase Storage, AWS S3, ...).
"""

import os
import uuid
from pathlib import Path

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.files.storage import FileSystemStorage
from django.http import FileResponse, Http404

PROOF_FOLDER = "payment-proofs"
QR_FOLDER = "payment-qr"


def _use_object_storage():
    return settings.PAYMENT_MEDIA_BACKEND == "s3"


def _object_storage(location):
    """Return a private S3-compatible storage scoped to one folder."""
    missing = [
        name
        for name, value in (
            ("R2_BUCKET_NAME", settings.R2_BUCKET_NAME),
            ("R2_ENDPOINT_URL", settings.R2_ENDPOINT_URL),
            ("R2_ACCESS_KEY_ID", settings.R2_ACCESS_KEY_ID),
            ("R2_SECRET_ACCESS_KEY", settings.R2_SECRET_ACCESS_KEY),
        )
        if not value
    ]
    if missing:
        raise ImproperlyConfigured(
            "PAYMENT_MEDIA_BACKEND=s3 requires: " + ", ".join(missing)
        )

    from storages.backends.s3 import S3Storage

    return S3Storage(
        bucket_name=settings.R2_BUCKET_NAME,
        access_key=settings.R2_ACCESS_KEY_ID,
        secret_key=settings.R2_SECRET_ACCESS_KEY,
        endpoint_url=settings.R2_ENDPOINT_URL,
        region_name=settings.R2_REGION,
        location=location,
        default_acl=None,
        querystring_auth=True,
        signature_version="s3v4",
        addressing_style=settings.R2_ADDRESSING_STYLE,
        file_overwrite=False,
    )


def proof_storage():
    if _use_object_storage():
        return _object_storage(PROOF_FOLDER)
    return FileSystemStorage(location=Path(settings.MEDIA_ROOT) / PROOF_FOLDER)


def qr_storage():
    if _use_object_storage():
        return _object_storage(QR_FOLDER)
    return FileSystemStorage(location=Path(settings.MEDIA_ROOT) / QR_FOLDER)


def store_proof(uploaded_file, user_id):
    extension = Path(uploaded_file.name).suffix.lower() or ".png"
    filename = f"{user_id}-{uuid.uuid4().hex}{extension}"
    name = proof_storage().save(filename, uploaded_file)
    return f"{PROOF_FOLDER}/{name}"


def store_qr_image(uploaded_file, config_id):
    extension = Path(uploaded_file.name).suffix.lower() or ".png"
    filename = f"qr-{config_id}-{uuid.uuid4().hex[:8]}{extension}"
    name = qr_storage().save(filename, uploaded_file)
    return f"{QR_FOLDER}/{name}"


def _safe_relative_path(relative_path, expected_folder):
    if not relative_path:
        raise Http404("File not found.")
    candidate = Path(relative_path)
    if candidate.is_absolute() or ".." in candidate.parts:
        raise Http404("File not found.")
    if candidate.parts and candidate.parts[0] != expected_folder:
        raise Http404("File not found.")
    return Path(*candidate.parts[1:]) if candidate.parts else candidate


def file_response_for(relative_path, expected_folder, filename=None):
    relative = _safe_relative_path(relative_path, expected_folder)
    storage = proof_storage() if expected_folder == PROOF_FOLDER else qr_storage()
    if not storage.exists(str(relative)):
        raise Http404("File not found.")
    response = FileResponse(
        storage.open(str(relative), "rb"),
        content_type="application/octet-stream",
    )
    response["Content-Disposition"] = (
        f'inline; filename="{os.path.basename(filename or relative)}"'
    )
    response["X-Content-Type-Options"] = "nosniff"
    return response
