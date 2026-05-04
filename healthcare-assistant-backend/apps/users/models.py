from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, name, role, password=None, **extra_fields):
        if not email:
            raise ValueError('Email address is required')
        email = self.normalize_email(email)
        user = self.model(email=email, name=name, role=role, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, name, password=None, role='doctor', **extra_fields):
        extra_fields.setdefault('is_staff', True)
        return self.create_user(email, name, role, password, **extra_fields)


class User(AbstractBaseUser):
    PATIENT = 'patient'
    DOCTOR = 'doctor'
    ROLE_CHOICES = [
        (PATIENT, 'Patient'),
        (DOCTOR, 'Doctor'),
    ]

    email = models.EmailField(unique=True)
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    phone = models.CharField(max_length=20, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['name', 'role']

    objects = UserManager()

    class Meta:
        db_table = 'users'

    def __str__(self):
        return f'{self.name} ({self.role})'

    # Required by Django admin and simplejwt
    def has_perm(self, perm, obj=None):
        return self.is_staff

    def has_module_perms(self, app_label):
        return self.is_staff


class PatientProfile(models.Model):
    GENDER_MALE = 'male'
    GENDER_FEMALE = 'female'
    GENDER_CHOICES = [
        (GENDER_MALE, 'Male'),
        (GENDER_FEMALE, 'Female'),
    ]

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name='patient_profile'
    )
    gender = models.CharField(
        max_length=10,
        choices=GENDER_CHOICES,
        blank=True,
    )
    age = models.IntegerField(null=True, blank=True)
    weight = models.FloatField(null=True, blank=True, help_text='kg')
    height = models.FloatField(null=True, blank=True, help_text='cm')
    blood_type = models.CharField(max_length=5, blank=True)
    chronic_conditions = models.JSONField(default=list, blank=True)
    allergies = models.JSONField(default=list, blank=True)
    assigned_doctors = models.ManyToManyField(
        User,
        blank=True,
        related_name='assigned_patients',
        limit_choices_to={'role': User.DOCTOR},
    )

    class Meta:
        db_table = 'patient_profiles'

    def __str__(self):
        return f'Profile: {self.user.name}'


class DoctorProfile(models.Model):
    SPECIALTY_CHOICES = [
        ('cardiologist', 'Heart - Cardiologist'),
        ('neurologist_neurosurgeon', 'Brain/Nerves - Neurologist, Neurosurgeon'),
        ('pediatrician', 'Children - Pediatrician'),
        ('gynecologist_obstetrician', "Women's health - Gynecologist / Obstetrician"),
        ('dermatologist', 'Skin - Dermatologist'),
        ('ophthalmologist', 'Eyes - Ophthalmologist'),
        ('orthopedic_surgeon', 'Bones/Joints - Orthopedic Surgeon'),
        ('oncologist', 'Cancer - Oncologist'),
        ('endocrinologist', 'Hormones - Endocrinologist'),
        ('nephrologist', 'Kidneys - Nephrologist'),
        ('pulmonologist', 'Lungs - Pulmonologist'),
        ('gastroenterologist', 'Gut/Digestion - Gastroenterologist'),
        ('psychiatrist', 'Mental health - Psychiatrist'),
        ('infectious_disease_specialist', 'Infections - Infectious Disease Specialist'),
        ('emergency_medicine_physician', 'Emergencies - Emergency Medicine Physician'),
        ('anesthesiologist', 'Anesthesia - Anesthesiologist'),
        ('radiologist', 'Radiology/Imaging - Radiologist'),
        ('pathologist', 'Pathology/Lab - Pathologist'),
        ('ent_otolaryngologist', 'Ears/Nose/Throat - ENT (Otolaryngologist)'),
        ('urologist', 'Urinary system - Urologist'),
        ('hematologist', 'Blood disorders - Hematologist'),
        ('geriatrician', 'Older adults - Geriatrician'),
        ('immunologist_rheumatologist', 'Immune system - Immunologist / Rheumatologist'),
        ('other', 'Other'),
    ]

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name='doctor_profile'
    )
    specialty = models.CharField(max_length=60, choices=SPECIALTY_CHOICES, blank=True, default='other')
    license_number = models.CharField(max_length=50, blank=True)
    hospital = models.CharField(max_length=200, blank=True)
    bio = models.TextField(blank=True)

    class Meta:
        db_table = 'doctor_profiles'

    def __str__(self):
        return f'Dr. {self.user.name}'
