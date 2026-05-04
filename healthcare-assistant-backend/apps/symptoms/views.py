from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Count
from django.db.models.functions import TruncDate

from apps.users.models import User
from services.gemini import gemini_service
from .models import SymptomSession
from .serializers import SymptomAnalyzeSerializer, SymptomSessionSerializer


def _ensure_patient(user):
    return user and user.role == User.PATIENT


class AnalyzeSymptomsView(APIView):
    def post(self, request):
        if not _ensure_patient(request.user):
            return Response(
                {'error': 'Only patients can analyze symptoms.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = SymptomAnalyzeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        symptoms_text = serializer.validated_data['symptoms_text']
        profile = getattr(request.user, 'patient_profile', None)
        patient_profile = {
            'age': getattr(profile, 'age', None),
            'chronic_conditions': getattr(profile, 'chronic_conditions', []),
            'allergies': getattr(profile, 'allergies', []),
        }

        ai_result = gemini_service.analyze_symptoms(symptoms_text, patient_profile)
        urgency = ai_result.get('urgency', 'see_a_doctor')

        session = SymptomSession.objects.create(
            patient=request.user,
            symptoms_text=symptoms_text,
            ai_response=ai_result,
            urgency_level=urgency,
        )

        return Response(SymptomSessionSerializer(session).data, status=status.HTTP_201_CREATED)


class SymptomHistoryView(APIView):
    def get(self, request):
        if not _ensure_patient(request.user):
            return Response(
                {'error': 'Only patients can view symptom history.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        sessions = SymptomSession.objects.filter(patient=request.user)
        return Response(SymptomSessionSerializer(sessions, many=True).data)


class SymptomStatsView(APIView):
    def get(self, request):
        if not _ensure_patient(request.user):
            return Response(
                {'error': 'Only patients can view symptom stats.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        qs = SymptomSession.objects.filter(patient=request.user)
        total_sessions = qs.count()
        urgency_rows = qs.values('urgency_level').annotate(count=Count('id'))
        urgency_counts = {'self-care': 0, 'see_a_doctor': 0, 'emergency': 0}
        for row in urgency_rows:
            urgency_counts[row['urgency_level']] = row['count']

        trend_rows = (
            qs.annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(count=Count('id'))
            .order_by('-day')[:7]
        )
        trend = [
            {'date': row['day'].isoformat() if row['day'] else None, 'count': row['count']}
            for row in reversed(list(trend_rows))
        ]

        return Response(
            {
                'total_sessions': total_sessions,
                'urgency_counts': urgency_counts,
                'trend_last_7_days': trend,
            }
        )
