from django.db.models import ProtectedError
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.viewsets import ModelViewSet
from rest_framework import filters


from core.exceptions import ConflictAPIException
from users.permissions import (
    ActionPermissions,
    ObjectPermissions,
)
from core.views.mixins import HierarchyQuerySetMixin, OptionsMixin


class BaseModelViewSet(
    OptionsMixin,
    HierarchyQuerySetMixin,
    ModelViewSet,
):
    permission_classes = (ActionPermissions, ObjectPermissions)
    filter_backends = (
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    )
    ordering = "-created_at"
    hierarchy_queryset_excluded_actions = ["options"]

    def perform_create(self, serializer, extra_fields=None):
        if extra_fields is None:
            extra_fields = {}

        if hasattr(self.queryset.model, "created_by"):
            extra_fields["created_by"] = self.request.user
        if hasattr(self.queryset.model, "updated_by"):
            extra_fields["updated_by"] = self.request.user
        if hasattr(self.queryset.model, "assigned_to") and not serializer.validated_data.get(
            "assigned_to"
        ):
            extra_fields["assigned_to"] = self.request.user
        return serializer.save(**extra_fields)

    def perform_update(self, serializer, extra_fields=None):
        if extra_fields is None:
            extra_fields = {}

        if hasattr(self.queryset.model, "updated_by"):
            extra_fields["updated_by"] = self.request.user
        return serializer.save(**extra_fields)

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError:
            raise ConflictAPIException(
                "Record cannot be deleted, it has related records."
            )
