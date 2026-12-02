"""Payment file storage backend selection (filesystem vs S3-compatible)."""

import pytest
from django.core.exceptions import ImproperlyConfigured
from django.core.files.storage import FileSystemStorage
from django.test import override_settings

from apps.payments.storage import PROOF_FOLDER, proof_storage, qr_storage

S3_SETTINGS = {
    "PAYMENT_MEDIA_BACKEND": "s3",
    "R2_BUCKET_NAME": "invictoria-payments",
    "R2_ENDPOINT_URL": "https://example.r2.cloudflarestorage.com",
    "R2_ACCESS_KEY_ID": "key",
    "R2_SECRET_ACCESS_KEY": "secret",
}


def test_default_storage_is_filesystem():
    storage = proof_storage()
    assert isinstance(storage, FileSystemStorage)
    assert storage.location.replace("\\", "/").endswith(PROOF_FOLDER)


@override_settings(**S3_SETTINGS)
def test_s3_storage_is_scoped_per_folder():
    from storages.backends.s3 import S3Storage

    proof = proof_storage()
    qr = qr_storage()

    assert isinstance(proof, S3Storage)
    assert isinstance(qr, S3Storage)
    assert proof.location == "payment-proofs"
    assert qr.location == "payment-qr"


@override_settings(
    PAYMENT_MEDIA_BACKEND="s3",
    R2_BUCKET_NAME="",
    R2_ENDPOINT_URL="",
    R2_ACCESS_KEY_ID="",
    R2_SECRET_ACCESS_KEY="",
)
def test_s3_requires_configuration():
    with pytest.raises(ImproperlyConfigured, match="R2_BUCKET_NAME"):
        proof_storage()


def test_verify_r2_storage_rejects_filesystem_backend():
    from django.core.management import call_command
    from django.core.management.base import CommandError

    with pytest.raises(CommandError, match="PAYMENT_MEDIA_BACKEND must be 's3'"):
        call_command("verify_r2_storage")


@override_settings(**S3_SETTINGS)
def test_verify_r2_storage_uploads_reads_and_deletes(tmp_path, monkeypatch):
    from io import StringIO
    from django.core.management import call_command

    temp_storage = FileSystemStorage(location=tmp_path)
    monkeypatch.setattr(
        "apps.payments.management.commands.verify_r2_storage.proof_storage",
        lambda: temp_storage,
    )

    out = StringIO()
    call_command("verify_r2_storage", stdout=out)
    output = out.getvalue()

    assert "PAYMENT_MEDIA_BACKEND: s3" in output
    assert "Verified upload, retrieval, and byte integrity." in output
    assert "Cleaned up test object:" in output
    assert list(tmp_path.iterdir()) == []
    assert "secret" not in output
