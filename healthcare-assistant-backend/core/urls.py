from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('apps.users.urls')),
    path('api/symptoms/', include('apps.symptoms.urls')),
    path('api/images/', include('apps.images.urls')),
    path('api/doctors/', include('apps.doctors.urls')),
    path('api/recommendations/', include('apps.recommendations.urls')),
    path('api/chatbot/', include('apps.chatbot.urls')),
]
