from rest_framework import serializers
from .models import Employee, Attendance

class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = ['id', 'fullname', 'email', 'department', 'employee_id']
        read_only_fields = ['employee_id']

class AttendanceSerializer(serializers.ModelSerializer):
    employee_fullname = serializers.CharField(source='employee.fullname', read_only=True)
    employee_id = serializers.CharField(source='employee.employee_id', read_only=True)
    employee_department = serializers.CharField(source='employee.department', read_only=True)

    class Meta:
        model = Attendance
        fields = [
            'id', 
            'employee', 
            'employee_id', 
            'employee_fullname', 
            'employee_department', 
            'date', 
            'clock_in', 
            'clock_out', 
            'work_description', 
            'working_hours'
        ]
        read_only_fields = ['date', 'clock_in', 'clock_out', 'working_hours']
