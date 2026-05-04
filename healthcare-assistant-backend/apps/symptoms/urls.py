from django.urls import path
from .views import AnalyzeSymptomsView, SymptomHistoryView, SymptomStatsView

urlpatterns = [
    path('analyze/', AnalyzeSymptomsView.as_view(), name='symptoms-analyze'),
    path('history/', SymptomHistoryView.as_view(), name='symptoms-history'),
    path('stats/', SymptomStatsView.as_view(), name='symptoms-stats'),
]
