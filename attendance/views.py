import re
import io
import base64
import qrcode
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from decimal import Decimal

from .models import Employee, Attendance
from .serializers import EmployeeSerializer, AttendanceSerializer

@api_view(['POST'])
def register_employee(request):
    fullname = request.data.get('fullname')
    email = request.data.get('email')
    department = request.data.get('department')

    if not fullname or not email or not department:
        return Response(
            {"error": "fullname, email, and department are required fields."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if Employee.objects.filter(email=email).exists():
        return Response(
            {"error": "An employee with this email already exists."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Generate next employee ID (EMP-1001, EMP-1002, etc.)
    employees = Employee.objects.filter(employee_id__startswith='EMP-')
    max_num = 1000
    for emp in employees:
        match = re.search(r'EMP-(\d+)', emp.employee_id)
        if match:
            num = int(match.group(1))
            if num > max_num:
                max_num = num
    next_id = f"EMP-{max_num + 1}"

    # Create Employee
    employee = Employee.objects.create(
        fullname=fullname,
        email=email,
        department=department,
        employee_id=next_id
    )

    # Generate base64 QR Code containing the employee ID
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(next_id)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    qr_code_base64 = base64.b64encode(buffered.getvalue()).decode('utf-8')

    serializer = EmployeeSerializer(employee)
    data = serializer.data
    data['qr_code'] = qr_code_base64

    return Response(data, status=status.HTTP_201_CREATED)

@api_view(['POST'])
def clock_in(request):
    employee_id = request.data.get('employee_id')

    if not employee_id:
        return Response(
            {"error": "employee_id is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        employee = Employee.objects.get(employee_id=employee_id)
    except Employee.DoesNotExist:
        return Response(
            {"error": f"Employee with ID {employee_id} does not exist."},
            status=status.HTTP_404_NOT_FOUND
        )

    today = timezone.localtime().date()

    # Prevent multiple clock-ins per day
    if Attendance.objects.filter(employee=employee, date=today).exists():
        return Response(
            {"error": "Already clocked in for today."},
            status=status.HTTP_400_BAD_REQUEST
        )

    attendance = Attendance.objects.create(
        employee=employee,
        date=today,
        clock_in=timezone.localtime()
    )

    serializer = AttendanceSerializer(attendance)
    return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['POST'])
def clock_out(request):
    employee_id = request.data.get('employee_id')
    work_description = request.data.get('work_description', '')

    if not employee_id:
        return Response(
            {"error": "employee_id is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        employee = Employee.objects.get(employee_id=employee_id)
    except Employee.DoesNotExist:
        return Response(
            {"error": f"Employee with ID {employee_id} does not exist."},
            status=status.HTTP_404_NOT_FOUND
        )

    today = timezone.localtime().date()

    attendance = Attendance.objects.filter(employee=employee, date=today).first()

    if not attendance:
        return Response(
            {"error": "No clock-in record found for today. Please clock in first."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if attendance.clock_out is not None:
        return Response(
            {"error": "Already clocked out for today."},
            status=status.HTTP_400_BAD_REQUEST
        )

    now = timezone.localtime()
    duration = now - attendance.clock_in
    hours = duration.total_seconds() / 3600.0

    attendance.clock_out = now
    attendance.work_description = work_description
    attendance.working_hours = Decimal(str(round(hours, 2)))
    attendance.save()

    serializer = AttendanceSerializer(attendance)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET'])
def attendance_history(request):
    attendances = Attendance.objects.all().order_by('-date', '-clock_in')
    serializer = AttendanceSerializer(attendances, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)
