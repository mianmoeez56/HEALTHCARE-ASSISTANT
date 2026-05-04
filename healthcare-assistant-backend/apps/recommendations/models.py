from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.symptoms.models import SymptomSession


class DietRecommendation(models.Model):
    patient = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='diet_recommendations',
        limit_choices_to={'role': 'patient'},
    )
    based_on_session = models.ForeignKey(
        SymptomSession,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='diet_recommendations',
    )
    recommendation_data = models.JSONField(default=dict, blank=True)
    generated_at = models.DateTimeField(default=timezone.now)
    valid_until = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'diet_recommendations'

    def __str__(self):
        return f'DietRecommendation({self.patient_id}, {self.generated_at.isoformat()})'
