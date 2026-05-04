from django.urls import path
from .views import MedicalImageUploadView, MedicalImageListView

urlpatterns = [
    path('upload/', MedicalImageUploadView.as_view(), name='images-upload'),
    path('', MedicalImageListView.as_view(), name='images-list'),
]
