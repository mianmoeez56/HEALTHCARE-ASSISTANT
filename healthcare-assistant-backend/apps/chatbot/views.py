from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from services.gemini import gemini_service
from .models import ChatMessage, ChatThread
from .serializers import SendMessageSerializer, ChatMessageSerializer, ChatThreadSerializer


def _derive_title(message: str) -> str:
    title = (message or '').strip().split('\n')[0]
    title = ' '.join(title.split())
    return (title[:60] + '...') if len(title) > 60 else (title or 'New Chat')


class SendChatMessageView(APIView):
    def post(self, request):
        serializer = SendMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = serializer.validated_data['message']
        thread_id = serializer.validated_data.get('thread_id')

        if thread_id:
            try:
                thread = ChatThread.objects.get(id=thread_id, user=request.user)
            except ChatThread.DoesNotExist:
                return Response({'error': 'Chat thread not found.'}, status=status.HTTP_404_NOT_FOUND)
        else:
            thread = ChatThread.objects.create(
                user=request.user,
                title=_derive_title(message),
            )

        ChatMessage.objects.create(user=request.user, thread=thread, role='user', content=message)

        result = gemini_service.chat_with_summary(
            previous_summary=thread.context_summary,
            new_message=message,
        )
        reply = result.get('answer', '')
        updated_summary = result.get('summary', thread.context_summary)
        assistant_msg = ChatMessage.objects.create(
            user=request.user, thread=thread, role='assistant', content=reply
        )
        thread.context_summary = updated_summary
        thread.save(update_fields=['context_summary', 'updated_at'])

        return Response(
            {
                'reply': reply,
                'message': ChatMessageSerializer(assistant_msg).data,
                'thread': ChatThreadSerializer(thread).data,
            },
            status=status.HTTP_201_CREATED,
        )


class ChatHistoryView(APIView):
    def get(self, request):
        thread_id = request.query_params.get('thread_id')
        if not thread_id:
            return Response([])
        try:
            thread = ChatThread.objects.get(id=thread_id, user=request.user)
        except ChatThread.DoesNotExist:
            return Response([], status=status.HTTP_200_OK)
        messages = ChatMessage.objects.filter(user=request.user, thread=thread).order_by('-timestamp')[:100]
        messages = list(reversed(messages))
        return Response(ChatMessageSerializer(messages, many=True).data)


class ChatThreadListView(APIView):
    def get(self, request):
        threads = ChatThread.objects.filter(user=request.user).order_by('-updated_at')[:10]
        return Response(ChatThreadSerializer(threads, many=True).data)
