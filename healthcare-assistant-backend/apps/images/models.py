from django.conf import settings
from django.db import models


class MedicalImage(models.Model):
    IMAGE_TYPES = [
        ('prescription', 'Prescription'),
        ('report', 'Report'),
        ('xray', 'X-Ray'),
        ('skin', 'Skin'),
        ('other', 'Other'),
    ]

    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='medical_images',
        limit_choices_to={'role': 'patient'},
    )
    s3_key = models.CharField(max_length=1024)
    image_type = models.CharField(max_length=30, choices=IMAGE_TYPES, default='other')
    ai_title = models.CharField(max_length=200, blank=True, null=True)
    original_filename = models.CharField(max_length=255, blank=True)
    mime_type = models.CharField(max_length=100, blank=True)
    ocr_text = models.TextField(blank=True)
    ai_analysis = models.TextField(blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'medical_images'
        ordering = ['-uploaded_at']

    def __str__(self):
        return f'MedicalImage({self.patient_id}, {self.image_type})'
