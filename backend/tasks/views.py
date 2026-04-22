from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.db.models import Count

from .models import Task
from .serializers import TaskSerializer, TaskCreateUpdateSerializer
from .filters import TaskFilter


class TaskViewSet(viewsets.ModelViewSet):

    queryset = Task.objects.prefetch_related('task_tags').all()
    filter_backends = [DjangoFilterBackend,
                       filters.SearchFilter,
                       filters.OrderingFilter]
    filterset_class  = TaskFilter
    search_fields    = ['title', 'description', 'task_tags__name']
    ordering_fields  = ['due_date', 'priority', 'title',
                        'created_at', 'updated_at']
    ordering         = ['-created_at']

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return TaskCreateUpdateSerializer
        return TaskSerializer

    @action(detail=True, methods=['patch'])
    def toggle(self, request, pk=None):
        task = self.get_object()
        task.completed = not task.completed
        task.save(update_fields=['completed', 'updated_at'])
        return Response(TaskSerializer(task).data)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        today = timezone.localdate()
        qs    = Task.objects.all()
        return Response({
            'total':     qs.count(),
            'completed': qs.filter(completed=True).count(),
            'pending':   qs.filter(completed=False).count(),
            'overdue':   qs.filter(completed=False,
                            due_date__lt=today).count(),
            'today':     qs.filter(completed=False,
                            due_date=today).count(),
            'by_priority': {
                'high':   qs.filter(priority='high',
                            completed=False).count(),
                'medium': qs.filter(priority='medium',
                            completed=False).count(),
                'low':    qs.filter(priority='low',
                            completed=False).count(),
            },
            'by_category': list(
                qs.values('category')
                  .annotate(count=Count('id'))
                  .order_by('category')
            ),
            'today_progress': {
                'total': qs.filter(due_date=today).count(),
                'done':  qs.filter(due_date=today,
                            completed=True).count(),
            }
        })

    @action(detail=False, methods=['get'])
    def today(self, request):
        qs = self.get_queryset().filter(
            due_date=timezone.localdate(), completed=False)
        return Response(TaskSerializer(qs, many=True).data)

    @action(detail=False, methods=['get'])
    def overdue(self, request):
        qs = self.get_queryset().filter(
            due_date__lt=timezone.localdate(), completed=False)
        return Response(TaskSerializer(qs, many=True).data)

    @action(detail=False, methods=['delete'])
    def clear_completed(self, request):
        deleted, _ = Task.objects.filter(completed=True).delete()
        return Response({'deleted': deleted})