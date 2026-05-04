from django.urls import path
from .views import (
    DoctorPatientsListView,
    DoctorPatientDetailView,
    DoctorAddNoteView,
    DoctorDashboardStatsView,
    PatientDoctorDirectoryView,
    PatientAssignDoctorView,
    PatientUnassignDoctorView,
)

urlpatterns = [
    path('dashboard-stats/', DoctorDashboardStatsView.as_view(), name='doctor-dashboard-stats'),
    path('patients/', DoctorPatientsListView.as_view(), name='doctor-patients-list'),
    path('patients/<int:patient_id>/', DoctorPatientDetailView.as_view(), name='doctor-patient-detail'),
    path('patients/<int:patient_id>/notes/', DoctorAddNoteView.as_view(), name='doctor-add-note'),
    path('directory/', PatientDoctorDirectoryView.as_view(), name='patient-doctor-directory'),
    path('assign/<int:doctor_id>/', PatientAssignDoctorView.as_view(), name='patient-assign-doctor'),
    path('unassign/<int:doctor_id>/', PatientUnassignDoctorView.as_view(), name='patient-unassign-doctor'),
]
