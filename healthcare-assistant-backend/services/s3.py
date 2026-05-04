"""
AWS S3 service wrapper.
Handles upload, presigned URL generation, download, and deletion.
Uses IAM credentials from Django settings (set via .env).
"""
import logging
import uuid
from django.conf import settings
import boto3
from botocore.exceptions import ClientError

logger = logging.getLogger(__name__)


class S3Service:
    def __init__(self):
        self.client = boto3.client(
            's3',
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION,
        )
        self.bucket = settings.S3_BUCKET

    def upload_file(
        self,
        file_bytes: bytes,
        folder: str = 'uploads',
        filename: str | None = None,
        content_type: str = 'image/jpeg',
    ) -> str | None:
        """
        Upload bytes to S3. Returns the object key on success, None on failure.
        Key format: <folder>/<uuid>-<filename>
        """
        if not filename:
            filename = f'{uuid.uuid4().hex}.jpg'
        key = f'{folder}/{uuid.uuid4().hex}-{filename}'
        try:
            self.client.put_object(
                Bucket=self.bucket,
                Key=key,
                Body=file_bytes,
                ContentType=content_type,
            )
            return key
        except ClientError as e:
            logger.error('S3 upload error: %s', e)
            return None

    def get_presigned_url(self, key: str, expiry_seconds: int = 900) -> str | None:
        """Generate a presigned GET URL valid for `expiry_seconds` (default 15 min)."""
        try:
            url = self.client.generate_presigned_url(
                'get_object',
                Params={'Bucket': self.bucket, 'Key': key},
                ExpiresIn=expiry_seconds,
            )
            return url
        except ClientError as e:
            logger.error('S3 presigned URL error: %s', e)
            return None

    def get_file_bytes(self, key: str) -> bytes | None:
        """Download file bytes from S3 (used to pass images to Gemini)."""
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
            return response['Body'].read()
        except ClientError as e:
            logger.error('S3 download error: %s', e)
            return None

    def delete_file(self, key: str) -> bool:
        """Delete an object from S3. Returns True on success."""
        try:
            self.client.delete_object(Bucket=self.bucket, Key=key)
            return True
        except ClientError as e:
            logger.error('S3 delete error: %s', e)
            return False


s3_service = S3Service()
