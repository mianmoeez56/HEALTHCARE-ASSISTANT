from rest_framework import serializers
from .models import MedicalImage


class MedicalImageUploadSerializer(serializers.Serializer):
    # Use FileField instead of ImageField for better web compatibility.
    # Browser blobs can fail strict ImageField validation even when valid bytes.
    image = serializers.FileField()
    image_type = serializers.ChoiceField(
        choices=[choice[0] for choice in MedicalImage.IMAGE_TYPES],
        default='other',
    )


class MedicalImageSerializer(serializers.ModelSerializer):
    presigned_url = serializers.CharField(read_only=True)

    class Meta:
        model = MedicalImage
        fields = [
            'id',
            'image_type',
            'ai_title',
            'original_filename',
            'mime_type',
            'ocr_text',
            'ai_analysis',
            'uploaded_at',
            'presigned_url',
        ]
