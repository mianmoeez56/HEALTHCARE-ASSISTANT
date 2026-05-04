from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.db.models import Count

from apps.users.models import User, PatientProfile
from apps.symptoms.models import SymptomSession
from apps.images.models import MedicalImage
from apps.notes.models import DoctorNote
from services.s3 import s3_service
from .serializers import (
    DoctorPatientListSerializer,
    DoctorPatientDetailSerializer,
    DoctorNoteSerializer,
    CreateDoctorNoteSerializer,
    DoctorDirectorySerializer,
)

SPECIALTY_KEYWORDS = {
    'cardiologist': ['heart', 'cardiology', 'cardiologist'],
    'neurologist_neurosurgeon': ['brain', 'nerves', 'neurology', 'neurosurgeon'],
    'pediatrician': ['children', 'pediatrician', 'pediatrics'],
    'gynecologist_obstetrician': ['women', 'womens', 'gynecologist', 'obstetrician', 'obstetrics'],
    'dermatologist': ['skin', 'dermatologist', 'dermatology'],
    'ophthalmologist': ['eyes', 'ophthalmologist'],
    'orthopedic_surgeon': ['bones', 'joints', 'orthopedic'],
    'oncologist': ['cancer', 'oncologist'],
    'endocrinologist': ['hormones', 'endocrinologist'],
    'nephrologist': ['kidneys', 'nephrologist'],
    'pulmonologist': ['lungs', 'pulmonologist'],
    'gastroenterologist': ['gut', 'digestion', 'gastroenterologist'],
    'psychiatrist': ['mental', 'psychiatrist'],
    'infectious_disease_specialist': ['infections', 'infectious'],
    'emergency_medicine_physician': ['emergencies', 'emergency'],
    'anesthesiologist': ['anesthesia', 'anesthesiologist'],
    'radiologist': ['radiology', 'imaging', 'radiologist'],
    'pathologist': ['pathology', 'lab', 'pathologist'],
    'ent_otolaryngologist': ['ears', 'nose', 'throat', 'ent', 'otolaryngologist'],
    'urologist': ['urinary', 'urologist'],
    'hematologist': ['blood', 'hematologist'],
    'geriatrician': ['older adults', 'geriatrician'],
    'immunologist_rheumatologist': ['immune', 'immunologist', 'rheumatologist'],
    'other': ['other'],
}


def _ensure_doctor(user):
    return user and user.role == User.DOCTOR


def _get_assigned_patient_or_404(doctor, patient_id):
    return get_object_or_404(
        User.objects.filter(
            role=User.PATIENT,
            patient_profile__assigned_doctors=doctor,
        ),
        id=patient_id,
    )


class DoctorPatientsListView(APIView):
    def get(self, request):
        if not _ensure_doctor(request.user):
            return Response({'error': 'Only doctors can access this endpoint.'}, status=403)
        patients = User.objects.filter(
            role=User.PATIENT,
            patient_profile__assigned_doctors=request.user,
        ).select_related('patient_profile').distinct()
        return Response(DoctorPatientListSerializer(patients, many=True).data)


class DoctorPatientDetailView(APIView):
    def get(self, request, patient_id):
        if not _ensure_doctor(request.user):
            return Response({'error': 'Only doctors can access this endpoint.'}, status=403)

        patient = _get_assigned_patient_or_404(request.user, patient_id)
        profile = getattr(patient, 'patient_profile', None)
        symptom_history = SymptomSession.objects.filter(patient=patient)[:20]
        medical_images = list(MedicalImage.objects.filter(patient=patient)[:20])
        doctor_notes = DoctorNote.objects.filter(patient=patient)[:20]

        images_data = []
        for image in medical_images:
            image_data = {
                'id': image.id,
                'image_type': image.image_type,
                'ai_title': image.ai_title,
                'original_filename': image.original_filename,
                'mime_type': image.mime_type,
                'ocr_text': image.ocr_text,
                'ai_analysis': image.ai_analysis,
                'uploaded_at': image.uploaded_at,
                'presigned_url': s3_service.get_presigned_url(image.s3_key),
            }
            images_data.append(image_data)

        payload = {
            'patient': patient,
            'patient_profile': {
                'age': getattr(profile, 'age', None),
                'weight': getattr(profile, 'weight', None),
                'height': getattr(profile, 'height', None),
                'blood_type': getattr(profile, 'blood_type', ''),
                'chronic_conditions': getattr(profile, 'chronic_conditions', []),
                'allergies': getattr(profile, 'allergies', []),
            },
            'symptom_history': symptom_history,
            'medical_images': images_data,
            'doctor_notes': doctor_notes,
        }
        return Response(DoctorPatientDetailSerializer(payload).data)


class DoctorAddNoteView(APIView):
    def post(self, request, patient_id):
        if not _ensure_doctor(request.user):
            return Response({'error': 'Only doctors can access this endpoint.'}, status=403)

        patient = _get_assigned_patient_or_404(request.user, patient_id)
        serializer = CreateDoctorNoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        note = DoctorNote.objects.create(
            doctor=request.user,
            patient=patient,
            clinical_note=serializer.validated_data['clinical_note'],
            diagnosis=serializer.validated_data.get('diagnosis', ''),
            treatment_plan=serializer.validated_data.get('treatment_plan', ''),
        )
        return Response(DoctorNoteSerializer(note).data, status=status.HTTP_201_CREATED)


class DoctorDashboardStatsView(APIView):
    def get(self, request):
        if not _ensure_doctor(request.user):
            return Response({'error': 'Only doctors can access this endpoint.'}, status=403)

        assigned_patients_qs = User.objects.filter(
            role=User.PATIENT,
            patient_profile__assigned_doctors=request.user,
        ).distinct()
        assigned_patient_ids = list(assigned_patients_qs.values_list('id', flat=True))
        total_assigned_patients = len(assigned_patient_ids)

        symptom_qs = SymptomSession.objects.filter(patient_id__in=assigned_patient_ids)
        image_qs = MedicalImage.objects.filter(patient_id__in=assigned_patient_ids)
        note_qs = DoctorNote.objects.filter(doctor=request.user)

        urgency_rows = symptom_qs.values('urgency_level').annotate(count=Count('id'))
        urgency_counts = {'self-care': 0, 'see_a_doctor': 0, 'emergency': 0}
        for row in urgency_rows:
            urgency_counts[row['urgency_level']] = row['count']

        top_patient_rows = (
            symptom_qs.values('patient__id', 'patient__name')
            .annotate(count=Count('id'))
            .order_by('-count')[:5]
        )
        top_patients = [
            {
                'patient_id': row['patient__id'],
                'patient_name': row['patient__name'],
                'symptom_sessions': row['count'],
            }
            for row in top_patient_rows
        ]

        return Response(
            {
                'total_assigned_patients': total_assigned_patients,
                'total_symptom_sessions': symptom_qs.count(),
                'total_medical_images': image_qs.count(),
                'total_notes_written': note_qs.count(),
                'urgency_counts': urgency_counts,
                'top_patients_by_sessions': top_patients,
            }
        )


class PatientDoctorDirectoryView(APIView):
    def get(self, request):
        if not request.user or request.user.role != User.PATIENT:
            return Response({'error': 'Only patients can access this endpoint.'}, status=403)
        query = (request.query_params.get('q') or '').strip()
        doctors = list(User.objects.filter(role=User.DOCTOR).select_related('doctor_profile').order_by('name'))
        if query:
            q = query.lower()
            filtered = []
            for doctor in doctors:
                profile = getattr(doctor, 'doctor_profile', None)
                specialty_code = getattr(profile, 'specialty', '') or ''
                specialty_label = (
                    profile.get_specialty_display().lower()
                    if profile and getattr(profile, 'specialty', '')
                    else ''
                )
                keyword_blob = ' '.join(SPECIALTY_KEYWORDS.get(specialty_code, []))
                haystack = ' '.join(
                    [
                        (doctor.name or '').lower(),
                        (doctor.email or '').lower(),
                        specialty_code.lower(),
                        specialty_label,
                        (getattr(profile, 'hospital', '') or '').lower(),
                        keyword_blob,
                    ]
                )
                if q in haystack:
                    filtered.append(doctor)
            doctors = filtered

        profile = getattr(request.user, 'patient_profile', None)
        assigned_ids = set()
        if profile:
            assigned_ids = set(profile.assigned_doctors.values_list('id', flat=True))
        serializer = DoctorDirectorySerializer(
            doctors,
            many=True,
            context={'assigned_doctor_ids': assigned_ids},
        )
        return Response(serializer.data)


class PatientAssignDoctorView(APIView):
    def post(self, request, doctor_id):
        if not request.user or request.user.role != User.PATIENT:
            return Response({'error': 'Only patients can access this endpoint.'}, status=403)
        profile = getattr(request.user, 'patient_profile', None)
        if not profile:
            return Response({'error': 'Profile not found.'}, status=status.HTTP_404_NOT_FOUND)
        doctor = get_object_or_404(User, id=doctor_id, role=User.DOCTOR)
        profile.assigned_doctors.add(doctor)
        return Response({'message': 'Doctor assigned successfully.'}, status=status.HTTP_200_OK)


class PatientUnassignDoctorView(APIView):
    def post(self, request, doctor_id):
        if not request.user or request.user.role != User.PATIENT:
            return Response({'error': 'Only patients can access this endpoint.'}, status=403)
        profile = getattr(request.user, 'patient_profile', None)
        if not profile:
            return Response({'error': 'Profile not found.'}, status=status.HTTP_404_NOT_FOUND)
        doctor = get_object_or_404(User, id=doctor_id, role=User.DOCTOR)
        profile.assigned_doctors.remove(doctor)
        return Response({'message': 'Doctor unassigned successfully.'}, status=status.HTTP_200_OK)
