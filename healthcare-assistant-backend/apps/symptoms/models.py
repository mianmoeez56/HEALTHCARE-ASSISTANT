from django.conf import settings
from django.db import models


class SymptomSession(models.Model):
    URGENCY_CHOICES = [
        ('self-care', 'Self Care'),
        ('see_a_doctor', 'See A Doctor'),
        ('emergency', 'Emergency'),
    ]

    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='symptom_sessions',
        limit_choices_to={'role': 'patient'},
    )
    symptoms_text = models.TextField()
    ai_response = models.JSONField(default=dict, blank=True)
    urgency_level = models.CharField(
        max_length=20,
        choices=URGENCY_CHOICES,
        default='see_a_doctor',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'symptom_sessions'
        ordering = ['-created_at']

    def __str__(self):
        return f'SymptomSession({self.patient_id}, {self.created_at.isoformat()})'
