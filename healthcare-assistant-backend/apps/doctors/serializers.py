from rest_framework import serializers

from apps.users.models import User, PatientProfile
from apps.symptoms.serializers import SymptomSessionSerializer
from apps.images.serializers import MedicalImageSerializer
from apps.notes.models import DoctorNote


class DoctorPatientListSerializer(serializers.ModelSerializer):
    profile = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'name', 'email', 'phone', 'profile']

    def get_profile(self, obj):
        p = getattr(obj, 'patient_profile', None)
        if not p:
            return None
        return {
            'age': p.age,
            'blood_type': p.blood_type,
            'chronic_conditions': p.chronic_conditions,
        }


class DoctorNoteSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='doctor.name', read_only=True)

    class Meta:
        model = DoctorNote
        fields = [
            'id',
            'doctor',
            'doctor_name',
            'patient',
            'clinical_note',
            'diagnosis',
            'treatment_plan',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'doctor', 'patient', 'created_at', 'updated_at']


class CreateDoctorNoteSerializer(serializers.Serializer):
    clinical_note = serializers.CharField(min_length=3, max_length=10000)
    diagnosis = serializers.CharField(required=False, allow_blank=True, max_length=10000)
    treatment_plan = serializers.CharField(required=False, allow_blank=True, max_length=10000)


class DoctorPatientDetailSerializer(serializers.Serializer):
    patient = DoctorPatientListSerializer()
    patient_profile = serializers.DictField()
    symptom_history = SymptomSessionSerializer(many=True)
    medical_images = MedicalImageSerializer(many=True)
    doctor_notes = DoctorNoteSerializer(many=True)


class DoctorDirectorySerializer(serializers.ModelSerializer):
    specialty = serializers.CharField(source='doctor_profile.specialty', read_only=True)
    specialty_label = serializers.CharField(source='doctor_profile.get_specialty_display', read_only=True)
    hospital = serializers.CharField(source='doctor_profile.hospital', read_only=True)
    is_assigned = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'name', 'email', 'specialty', 'specialty_label', 'hospital', 'is_assigned']

    def get_is_assigned(self, obj):
        assigned_ids = self.context.get('assigned_doctor_ids', set())
        return obj.id in assigned_ids
