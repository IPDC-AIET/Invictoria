"""Private storage helpers for manually uploaded payment proofs.

Files are never served through Django's public ``MEDIA_URL``. Every read goes
through a permission-checked view.
"""

import os
import uuid
from pathlib import Path

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.http import FileResponse, Http404

PROOF_FOLDER = "payment-proofs"
QR_FOLDER = "payment-qr"


def proof_storage():
    return FileSystemStorage(location=Path(settings.MEDIA_ROOT) / PROOF_FOLDER)


def qr_storage():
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
