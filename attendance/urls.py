from django.urls import path
from . import views

urlpatterns = [
    path('employees/register/', views.register_employee, name='register-employee'),
    path('attendance/clock-in/', views.clock_in, name='clock-in'),
    path('attendance/clock-out/', views.clock_out, name='clock-out'),
    path('attendance/history/', views.attendance_history, name='attendance-history'),
]
