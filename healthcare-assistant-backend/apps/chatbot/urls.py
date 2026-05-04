from django.urls import path
from .views import SendChatMessageView, ChatHistoryView, ChatThreadListView

urlpatterns = [
    path('threads/', ChatThreadListView.as_view(), name='chatbot-threads'),
    path('message/', SendChatMessageView.as_view(), name='chatbot-message'),
    path('history/', ChatHistoryView.as_view(), name='chatbot-history'),
]
