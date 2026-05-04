from rest_framework import serializers
from .models import ChatMessage, ChatThread


class SendMessageSerializer(serializers.Serializer):
    message = serializers.CharField(min_length=1, max_length=10000)
    thread_id = serializers.IntegerField(required=False, allow_null=True)


class ChatThreadSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatThread
        fields = ['id', 'title', 'updated_at']


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ['id', 'thread', 'role', 'content', 'timestamp']
