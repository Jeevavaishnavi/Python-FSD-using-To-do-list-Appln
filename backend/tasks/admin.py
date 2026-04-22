from django.contrib import admin
from .models import Task, Tag


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display   = ('title', 'priority', 'category',
                      'due_date', 'completed', 'created_at')
    list_filter    = ('priority', 'category', 'completed')
    search_fields  = ('title', 'description')
    list_editable  = ('completed',)
    ordering       = ('-created_at',)
    date_hierarchy = 'due_date'
    readonly_fields = ('created_at', 'updated_at')


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display  = ('name',)
    search_fields = ('name',)
