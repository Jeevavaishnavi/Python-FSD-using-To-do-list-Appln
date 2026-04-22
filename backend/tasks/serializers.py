from rest_framework import serializers
from .models import Task


class TaskSerializer(serializers.ModelSerializer):
    tags         = serializers.SerializerMethodField()
    is_overdue   = serializers.BooleanField(read_only=True)
    is_due_today = serializers.BooleanField(read_only=True)

    class Meta:
        model  = Task
        fields = [
            'id', 'title', 'description', 'due_date',
            'priority', 'category', 'completed', 'tags',
            'is_overdue', 'is_due_today',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_tags(self, obj):
        return list(obj.task_tags.values_list('name', flat=True))


class TaskCreateUpdateSerializer(serializers.ModelSerializer):
    tags         = serializers.ListField(
                        child=serializers.CharField(max_length=50),
                        default=list)
    is_overdue   = serializers.BooleanField(read_only=True)
    is_due_today = serializers.BooleanField(read_only=True)

    class Meta:
        model  = Task
        fields = [
            'id', 'title', 'description', 'due_date',
            'priority', 'category', 'completed', 'tags',
            'is_overdue', 'is_due_today',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def _sync_tags(self, task, tag_names):
        from .models import Tag
        task.task_tags.clear()
        for name in tag_names:
            name = name.strip()
            if name:
                tag, _ = Tag.objects.get_or_create(name=name)
                tag.task.add(task)

    def create(self, validated_data):
        tags = validated_data.pop('tags', [])
        task = Task.objects.create(**validated_data)
        self._sync_tags(task, tags)
        return task

    def update(self, instance, validated_data):
        tags = validated_data.pop('tags', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if tags is not None:
            self._sync_tags(instance, tags)
        return instance

    def to_representation(self, instance):
        return TaskSerializer(instance, context=self.context).data