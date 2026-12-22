import os
import random

import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'university_system.settings')
django.setup()

from students.models import Student

# Курс есть только у тех, кто сейчас учится
students = Student.objects.filter(status__in=['active', 'academic'], course__isnull=True)
count = 0
for student in students:
    student.course = random.randint(1, 4)
    student.save(update_fields=['course'])
    count += 1

print(f"Курс заполнен у {count} студентов")
