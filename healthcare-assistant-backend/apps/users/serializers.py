from rest_framework import serializers
from .models import User, PatientProfile, DoctorProfile


class PatientProfileSerializer(serializers.ModelSerializer):
    assigned_doctors = serializers.PrimaryKeyRelatedField(many=True, read_only=True)

    class Meta:
        model = PatientProfile
        fields = [
            'gender', 'age', 'weight', 'height', 'blood_type',
            'chronic_conditions', 'allergies', 'assigned_doctors',
        ]


class DoctorProfileSerializer(serializers.ModelSerializer):
    specialty_label = serializers.CharField(source='get_specialty_display', read_only=True)

    class Meta:
        model = DoctorProfile
        fields = ['specialty', 'specialty_label', 'license_number', 'hospital', 'bio']


class UserSerializer(serializers.ModelSerializer):
    patient_profile = PatientProfileSerializer(read_only=True)
    doctor_profile = DoctorProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = ['id', 'email', 'name', 'role', 'phone', 'date_joined',
                  'patient_profile', 'doctor_profile']
        read_only_fields = ['id', 'date_joined']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)
    age = serializers.IntegerField(write_only=True, required=False, min_value=1, max_value=120)
    gender = serializers.ChoiceField(
        choices=[PatientProfile.GENDER_MALE, PatientProfile.GENDER_FEMALE],
        write_only=True,
        required=False,
    )

    class Meta:
        model = User
        fields = [
            'email',
            'name',
            'role',
            'phone',
            'age',
            'gender',
            'password',
            'password_confirm',
        ]

    def validate_role(self, value):
        if value not in [User.PATIENT, User.DOCTOR]:
            raise serializers.ValidationError('Role must be "patient" or "doctor".')
        return value

    def validate(self, data):
        if data['password'] != data['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'Passwords do not match.'})
        if data.get('role') == User.PATIENT:
            if data.get('age') is None:
                raise serializers.ValidationError({'age': 'Age is required for patient registration.'})
            if not data.get('gender'):
                raise serializers.ValidationError({'gender': 'Gender is required for patient registration.'})
        return data

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        age = validated_data.pop('age', None)
        gender = validated_data.pop('gender', '')
        user = User(**validated_data)
        user.set_password(password)
        user.save()

        if user.role == User.PATIENT:
            PatientProfile.objects.create(user=user, age=age, gender=gender)
        elif user.role == User.DOCTOR:
            DoctorProfile.objects.create(user=user)

        return user


class UpdateProfileSerializer(serializers.ModelSerializer):
    """Allows updating own name, phone."""
    class Meta:
        model = User
        fields = ['name', 'phone']


class UpdatePatientProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientProfile
        fields = [
            'gender', 'age', 'weight', 'height', 'blood_type',
            'chronic_conditions', 'allergies',
        ]


class UpdateDoctorProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = DoctorProfile
        fields = ['specialty', 'license_number', 'hospital', 'bio']
