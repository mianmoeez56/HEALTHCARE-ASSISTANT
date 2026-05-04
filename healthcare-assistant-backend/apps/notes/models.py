from django.conf import settings
from django.db import models


class DoctorNote(models.Model):
    doctor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='doctor_notes_written',
        limit_choices_to={'role': 'doctor'},
    )
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='doctor_notes_received',
        limit_choices_to={'role': 'patient'},
    )
    clinical_note = models.TextField()
    diagnosis = models.TextField(blank=True)
    treatment_plan = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'doctor_notes'
        ordering = ['-created_at']

    def __str__(self):
        return f'DoctorNote({self.doctor_id}->{self.patient_id})'
