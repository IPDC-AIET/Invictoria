"""Safe smoke test for production S3/Cloudflare R2 payment storage."""

import uuid

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError

from apps.payments.storage import PROOF_FOLDER, proof_storage


class Command(BaseCommand):
    help = (
        "Verify PAYMENT_MEDIA_BACKEND=s3 and test upload, read, and cleanup of a "
        "small temporary file using the configured S3/R2 storage backend."
    )

    def handle(self, *args, **options):
        backend = getattr(settings, "PAYMENT_MEDIA_BACKEND", "")
        if backend != "s3":
            raise CommandError(
                f"PAYMENT_MEDIA_BACKEND must be 's3' (got '{backend or 'unset'}')."
            )

        self.stdout.write(f"PAYMENT_MEDIA_BACKEND: {backend}")
        self.stdout.write(f"R2_BUCKET_NAME: {settings.R2_BUCKET_NAME or '(unset)'}")
        self.stdout.write(f"R2_REGION: {settings.R2_REGION}")
        self.stdout.write(f"R2_ADDRESSING_STYLE: {settings.R2_ADDRESSING_STYLE}")

        try:
            storage = proof_storage()
        except ImproperlyConfigured as exc:
            raise CommandError(str(exc)) from exc

        key_name = f"_r2-smoke-{uuid.uuid4().hex}.txt"
        payload = f"invictoria-r2-smoke-{uuid.uuid4().hex}".encode("utf-8")
        saved_name = None

        try:
            saved_name = storage.save(key_name, ContentFile(payload))
            self.stdout.write(f"Uploaded test object: {PROOF_FOLDER}/{saved_name}")

            if not storage.exists(saved_name):
                raise CommandError("Uploaded test object could not be found via exists().")

            with storage.open(saved_name, "rb") as handle:
                retrieved = handle.read()

            if retrieved != payload:
                raise CommandError("Retrieved bytes do not match uploaded payload.")

            self.stdout.write(
                self.style.SUCCESS("Verified upload, retrieval, and byte integrity.")
            )
        except CommandError:
            raise
        except Exception as exc:
            raise CommandError(f"R2 storage check failed: {exc.__class__.__name__}: {exc}") from exc
        finally:
            if saved_name:
                try:
                    storage.delete(saved_name)
                    self.stdout.write(f"Cleaned up test object: {PROOF_FOLDER}/{saved_name}")
                except Exception as cleanup_exc:
                    self.stderr.write(
                        f"Warning: failed to delete test object '{saved_name}': "
                        f"{cleanup_exc.__class__.__name__}"
                    )
