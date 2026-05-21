# Mini Digital Attendance Tracker App

## Stack
### Frontend
- React
- TailwindCSS
- shadcn/ui
- Axios

### Backend
- Django
- Django Rest Framework
- SQLite/PostgreSQL

---

# UI Design Guide
Create a sleek, modern, colorful UI with light blue aesthetics.

### Style
- Light blue gradients
- Rounded cards
- Soft shadows
- Responsive layout
- Clean dashboard UI
- Smooth animations

---

# Features

## 1. Employee Registration
Register employee and auto-generate unique employee ID.

Example:
EMP-1001

Fields:
- fullname
- email
- department

---

## 2. Clock In
Employee:
- Scans QR code or enters employee ID
- Clicks Clock In

System saves:
- employee_id
- date
- clock_in time

Prevent multiple clock-ins per day.

---

## 3. Clock Out
Employee:
- Enters employee ID
- Clicks Clock Out
- Adds work description

System saves:
- clock_out time
- work description
- working hours

---

# Django Models

```python
class Employee(models.Model):
    fullname = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    department = models.CharField(max_length=100)
    employee_id = models.CharField(max_length=20, unique=True)