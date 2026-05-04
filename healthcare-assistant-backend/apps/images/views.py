from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser

from apps.users.models import User
from services.gemini import gemini_service
from services.s3 import s3_service
from .models import MedicalImage
from .serializers import MedicalImageSerializer, MedicalImageUploadSerializer


def _ensure_patient(user):
    return user and user.role == User.PATIENT


class MedicalImageUploadView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        content_type = (request.content_type or '').lower()
        if not content_type.startswith('multipart/form-data'):
            return Response(
                {
                    'error': (
                        'Unsupported media type. Please upload using multipart/form-data '
                        '(form field name: "image").'
                    )
                },
                status=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            )

        if not _ensure_patient(request.user):
            return Response(
                {'error': 'Only patients can upload medical images.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = MedicalImageUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        upload = serializer.validated_data['image']
        image_type = serializer.validated_data['image_type']
        image_bytes = upload.read()
        mime_type = upload.content_type or 'image/jpeg'
        filename = upload.name

        s3_key = s3_service.upload_file(
            file_bytes=image_bytes,
            folder='medical-images',
            filename=filename,
            content_type=mime_type,
        )
        if not s3_key:
            return Response(
                {'error': 'Failed to upload image to storage.'},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        ocr_text = gemini_service.extract_text_from_image(image_bytes, mime_type=mime_type)
        ai_analysis = gemini_service.analyze_medical_image(
            image_bytes,
            image_type=image_type,
            mime_type=mime_type,
        )
        ai_title = gemini_service.generate_image_title(
            image_type=image_type,
            ocr_text=ocr_text,
            analysis=ai_analysis,
        )

        image = MedicalImage.objects.create(
            patient=request.user,
            s3_key=s3_key,
            image_type=image_type,
            ai_title=ai_title,
            original_filename=filename,
            mime_type=mime_type,
            ocr_text=ocr_text,
            ai_analysis=ai_analysis,
        )

        data = MedicalImageSerializer(image).data
        data['presigned_url'] = s3_service.get_presigned_url(image.s3_key)
        return Response(data, status=status.HTTP_201_CREATED)


class MedicalImageListView(APIView):
    def get(self, request):
        if not _ensure_patient(request.user):
            return Response(
                {'error': 'Only patients can view uploaded images.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        images = MedicalImage.objects.filter(patient=request.user)
        payload = []
        for image in images:
            data = MedicalImageSerializer(image).data
            data['presigned_url'] = s3_service.get_presigned_url(image.s3_key)
            payload.append(data)
        return Response(payload)
