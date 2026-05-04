from django.urls import path
from .views import GenerateDietRecommendationView, DietRecommendationListView

urlpatterns = [
    path('generate/', GenerateDietRecommendationView.as_view(), name='recommendations-generate'),
    path('', DietRecommendationListView.as_view(), name='recommendations-list'),
]
