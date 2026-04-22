import django_filters
from django.utils import timezone
from .models import Task


class TaskFilter(django_filters.FilterSet):
    priority   = django_filters.CharFilter(field_name='priority')
    category   = django_filters.CharFilter(field_name='category')
    completed  = django_filters.BooleanFilter(field_name='completed')
    due_date   = django_filters.DateFilter(field_name='due_date')
    due_before = django_filters.DateFilter(field_name='due_date',
                    lookup_expr='lte')
    due_after  = django_filters.DateFilter(field_name='due_date',
                    lookup_expr='gte')
    overdue    = django_filters.BooleanFilter(method='filter_overdue')
    today      = django_filters.BooleanFilter(method='filter_today')

    class Meta:
        model  = Task
        fields = ['priority', 'category', 'completed', 'due_date']

    def filter_overdue(self, queryset, name, value):
        if value:
            return queryset.filter(
                due_date__lt=timezone.localdate(), completed=False)
        return queryset

    def filter_today(self, queryset, name, value):
        if value:
            return queryset.filter(due_date=timezone.localdate())
        return queryset