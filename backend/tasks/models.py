
from django.db import models
from django.utils import timezone


class Task(models.Model):

    PRIORITY_CHOICES = [
        ('low',    'Low'),
        ('medium', 'Medium'),
        ('high',   'High'),
    ]

    CATEGORY_CHOICES = [
        ('Work',     'Work'),
        ('Personal', 'Personal'),
        ('Health',   'Health'),
        ('Finance',  'Finance'),
        ('Study',    'Study'),
        ('Other',    'Other'),
    ]

    title       = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    due_date    = models.DateField(null=True, blank=True)
    priority    = models.CharField(max_length=10,
                    choices=PRIORITY_CHOICES, default='medium')
    category    = models.CharField(max_length=20,
                    choices=CATEGORY_CHOICES, default='Work')
    completed   = models.BooleanField(default=False)
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        db_table = 'tasks_task'

    def __str__(self):
        return f"[{self.priority.upper()}] {self.title}"

    @property
    def is_overdue(self):
        if self.due_date and not self.completed:
            return self.due_date < timezone.localdate()
        return False

    @property
    def is_due_today(self):
        if self.due_date:
            return self.due_date == timezone.localdate()
        return False


class Tag(models.Model):
    name = models.CharField(max_length=50, unique=True)
    task = models.ManyToManyField(Task,
                related_name='task_tags', blank=True)

    class Meta:
        db_table = 'tasks_tag'

    def __str__(self):
        return self.name