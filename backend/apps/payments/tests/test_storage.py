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
