from datetime import timedelta

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone

from apps.users.models import User
from apps.symptoms.models import SymptomSession
from services.gemini import gemini_service
from .models import DietRecommendation
from .serializers import DietRecommendationSerializer


def _ensure_patient(user):
    return user and user.role == User.PATIENT


class GenerateDietRecommendationView(APIView):
    def post(self, request):
        if not _ensure_patient(request.user):
            return Response({'error': 'Only patients can generate recommendations.'}, status=403)

        profile = getattr(request.user, 'patient_profile', None)
        patient_profile = {
            'age': getattr(profile, 'age', None),
            'weight': getattr(profile, 'weight', None),
            'height': getattr(profile, 'height', None),
            'blood_type': getattr(profile, 'blood_type', ''),
            'chronic_conditions': getattr(profile, 'chronic_conditions', []),
            'allergies': getattr(profile, 'allergies', []),
        }

        recent_symptoms = list(
            SymptomSession.objects.filter(patient=request.user)
            .values_list('symptoms_text', flat=True)[:5]
        )
        latest_session = SymptomSession.objects.filter(patient=request.user).first()

        recommendation_data = gemini_service.generate_diet_plan(patient_profile, recent_symptoms)
        now = timezone.now()
        rec, created = DietRecommendation.objects.get_or_create(
            patient=request.user,
            defaults={
                'based_on_session': latest_session,
                'recommendation_data': recommendation_data,
                'generated_at': now,
                'valid_until': now + timedelta(days=30),
            },
        )
        if not created:
            rec.based_on_session = latest_session
            rec.recommendation_data = recommendation_data
            rec.generated_at = now
            rec.valid_until = now + timedelta(days=30)
            rec.save(
                update_fields=[
                    'based_on_session',
                    'recommendation_data',
                    'generated_at',
                    'valid_until',
                ]
            )
        return Response(DietRecommendationSerializer(rec).data, status=status.HTTP_200_OK)


class DietRecommendationListView(APIView):
    def get(self, request):
        if not _ensure_patient(request.user):
            return Response({'error': 'Only patients can view recommendations.'}, status=403)
        rec = DietRecommendation.objects.filter(patient=request.user).first()
        if not rec:
            return Response(None)
        return Response(DietRecommendationSerializer(rec).data)
