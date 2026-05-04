from rest_framework import serializers
from .models import SymptomSession


class SymptomAnalyzeSerializer(serializers.Serializer):
    symptoms_text = serializers.CharField(min_length=5, max_length=5000)


class SymptomSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SymptomSession
        fields = [
            'id',
            'symptoms_text',
            'ai_response',
            'urgency_level',
            'created_at',
        ]
