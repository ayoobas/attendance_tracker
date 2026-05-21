import datetime
import base64
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Employee, Attendance

class AttendanceAPITests(APITestCase):

    def setUp(self):
        # Create a test employee
        self.employee = Employee.objects.create(
            fullname="John Doe",
            email="john@example.com",
            department="Engineering",
            employee_id="EMP-1001"
        )
        self.register_url = reverse('register-employee')
        self.clock_in_url = reverse('clock-in')
        self.clock_out_url = reverse('clock-out')
        self.history_url = reverse('attendance-history')

    def test_register_employee_success(self):
        """Test successful employee registration and auto-generation of ID and QR code."""
        data = {
            "fullname": "Jane Smith",
            "email": "jane@example.com",
            "department": "Design"
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['fullname'], "Jane Smith")
        # Since John Doe is EMP-1001, Jane Smith should be EMP-1002
        self.assertEqual(response.data['employee_id'], "EMP-1002")
        self.assertIn('qr_code', response.data)
        
        # Verify base64 QR code is decodeable
        try:
            decoded = base64.b64decode(response.data['qr_code'])
            self.assertTrue(len(decoded) > 0)
        except Exception:
            self.fail("qr_code is not valid base64 encoded data")

    def test_register_employee_missing_fields(self):
        """Test registration validation with missing fields."""
        data = {
            "fullname": "Jane Smith"
            # email and department missing
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)

    def test_register_employee_duplicate_email(self):
        """Test registration validation with duplicate email."""
        data = {
            "fullname": "John Clone",
            "email": "john@example.com", # already exists
            "department": "Marketing"
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)

    def test_clock_in_success(self):
        """Test successful clock in."""
        data = {"employee_id": self.employee.employee_id}
        response = self.client.post(self.clock_in_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['employee_id'], self.employee.employee_id)
        self.assertIsNotNone(response.data['clock_in'])
        self.assertIsNone(response.data['clock_out'])

    def test_clock_in_invalid_employee(self):
        """Test clock in with non-existent employee ID."""
        data = {"employee_id": "EMP-9999"}
        response = self.client.post(self.clock_in_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_clock_in_multiple_times(self):
        """Test that multiple clock-ins in the same day are blocked."""
        data = {"employee_id": self.employee.employee_id}
        # First clock in
        response1 = self.client.post(self.clock_in_url, data, format='json')
        self.assertEqual(response1.status_code, status.HTTP_201_CREATED)
        
        # Second clock in
        response2 = self.client.post(self.clock_in_url, data, format='json')
        self.assertEqual(response2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response2.data['error'], "Already clocked in for today.")

    def test_clock_out_success(self):
        """Test successful clock out and working hours calculation."""
        # 1. Clock in first
        today = timezone.localtime().date()
        attendance = Attendance.objects.create(
            employee=self.employee,
            date=today,
            clock_in=timezone.localtime() - datetime.timedelta(hours=4, minutes=30) # 4.5 hours ago
        )

        # 2. Clock out
        data = {
            "employee_id": self.employee.employee_id,
            "work_description": "Finished dashboard module and wrote tests."
        }
        response = self.client.post(self.clock_out_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(response.data['clock_out'])
        self.assertEqual(response.data['work_description'], "Finished dashboard module and wrote tests.")
        # Check working hours is approx 4.5
        working_hours = float(response.data['working_hours'])
        self.assertAlmostEqual(working_hours, 4.50, places=1)

    def test_clock_out_without_clock_in(self):
        """Test clock out fails if not clocked in today."""
        data = {
            "employee_id": self.employee.employee_id,
            "work_description": "No clock in record."
        }
        response = self.client.post(self.clock_out_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data['error'], "No clock-in record found for today. Please clock in first.")

    def test_clock_out_already_clocked_out(self):
        """Test clock out fails if already clocked out today."""
        today = timezone.localtime().date()
        Attendance.objects.create(
            employee=self.employee,
            date=today,
            clock_in=timezone.localtime() - datetime.timedelta(hours=1),
            clock_out=timezone.localtime(),
            work_description="Done",
            working_hours=1.00
        )

        data = {
            "employee_id": self.employee.employee_id,
            "work_description": "Trying to clock out again."
        }
        response = self.client.post(self.clock_out_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data['error'], "Already clocked out for today.")

    def test_attendance_history(self):
        """Test retrieving attendance history."""
        # Setup multiple attendances (normally unique per day, so let's mock different days)
        today = timezone.localtime().date()
        yesterday = today - datetime.timedelta(days=1)
        
        Attendance.objects.create(
            employee=self.employee,
            date=yesterday,
            clock_in=timezone.make_aware(datetime.datetime.combine(yesterday, datetime.time(9, 0))),
            clock_out=timezone.make_aware(datetime.datetime.combine(yesterday, datetime.time(17, 0))),
            work_description="Worked on backend config",
            working_hours=8.00
        )
        
        Attendance.objects.create(
            employee=self.employee,
            date=today,
            clock_in=timezone.localtime()
        )

        response = self.client.get(self.history_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)
        # Check ordering: newest date first
        self.assertEqual(response.data[0]['date'], str(today))
        self.assertEqual(response.data[1]['date'], str(yesterday))
