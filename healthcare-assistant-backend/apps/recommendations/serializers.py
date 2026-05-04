from rest_framework import serializers
from django.utils import timezone
from .models import DietRecommendation


class DietRecommendationSerializer(serializers.ModelSerializer):
    is_active = serializers.SerializerMethodField()
    days_remaining = serializers.SerializerMethodField()

    def get_is_active(self, obj):
        return bool(obj.valid_until and obj.valid_until >= timezone.now())

    def get_days_remaining(self, obj):
        if not obj.valid_until:
            return 0
        remaining = obj.valid_until - timezone.now()
        if remaining.total_seconds() <= 0:
            return 0
        return remaining.days + (1 if remaining.seconds > 0 else 0)

    class Meta:
        model = DietRecommendation
        fields = [
            'id',
            'based_on_session',
            'recommendation_data',
            'generated_at',
            'valid_until',
            'is_active',
            'days_remaining',
        ]
