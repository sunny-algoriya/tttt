from django.db.models import Q
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import transaction
from django.http import HttpResponse
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework.exceptions import ValidationError
from tablib import Dataset

from core.utils import get_row_errors, save_temp_file


class HierarchyQuerySetMixin:
    hierarchy_queryset_excluded_actions = []

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user

        if (
            user.is_superuser
            or self.action in self.hierarchy_queryset_excluded_actions
            or not hasattr(qs.model, "owner")
        ):
            return qs

        subordinate = self.get_all_subordinates(user)
        return qs.filter(owner__in=list(subordinate) + [user])

    def get_all_subordinates(self, user):
        """Get all users reporting to this user (recursively)"""

        subordinates = set()
        for subordinate in user.subordinates.all():
            subordinates.add(subordinate)
            subordinates.update(self.get_all_subordinates(subordinate))
        return subordinates


class OptionsMixin:
    option_label_field = "name"

    @action(
        detail=False,
        methods=["get"],
        url_path="options",
        permission_classes=[IsAuthenticated],
    )
    def options(self, request):
        return self.get_options(request)

    def get_options(self, request):
        selected_id = request.query_params.get("selected_id", None)
        search = request.query_params.get("search", None)

        # Filter queryset
        queryset = self.filter_queryset(self.get_queryset())

        # If selected_id is provided, ensure it's related record is included
        if selected_id and not search:
            queryset2 = self.get_queryset().filter(id=selected_id)
            queryset = (queryset | queryset2).distinct()

        if hasattr(queryset.model, "is_active"):
            queryset = queryset.filter(is_active=True)

        queryset = queryset[:10]

        options = [
            {"value": obj.id, "label": getattr(obj, self.option_label_field)}
            for obj in queryset
        ]
        return Response(options)


class ImportExportMixin:
    import_export_serializer_class = None
    import_export_omit_fields = []

    @action(detail=False, methods=["post"], url_path="import")
    @transaction.atomic
    def import_data(self, request):
        file = request.FILES["file"]

        dataset = Dataset()
        if (
            file.content_type
            == "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        ):
            dataset.load(file.read(), format="xlsx")
        elif file.content_type == "application/vnd.ms-excel":
            dataset.load(file.read(), format="xls")
        elif file.content_type == "text/csv":
            dataset.load(file.read().decode("utf-8"), format="csv")
        else:
            raise ValidationError({"detail": "Invalid file format"})
        if not dataset.dict:
            raise ValidationError({"detail": "No data found in the file"})

        serializer = self._get_import_export_serializer(
            data=dataset.dict, many=True, omit=self.import_export_omit_fields
        )
        if not serializer.is_valid():
            return Response(
                {"row_errors": get_row_errors(serializer)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer.save()
        return Response({"message": "Data imported successfully"})

    @action(
        detail=False,
        methods=["get"],
        url_path="import-template",
        permission_classes=[],
    )
    def download_import_template(self, request):
        serializer = self._get_import_export_serializer(
            omit=self.import_export_omit_fields
        )
        dataset = Dataset()
        dataset.headers = list(serializer.data.keys())

        response = HttpResponse(
            dataset.export("xlsx"),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        response["Content-Disposition"] = (
            f'attachment; filename="{self.queryset.model._meta.verbose_name_plural}_template.xlsx"'
        )
        return response

    @action(detail=False, methods=["get"], url_path="export")
    def export_data(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self._get_import_export_serializer(
            queryset, many=True, omit=self.import_export_omit_fields
        )
        dataset = Dataset()
        dataset.dict = serializer.data

        # Save file to temp
        file = SimpleUploadedFile(
            f"{self.queryset.model._meta.verbose_name_plural}.xlsx",
            dataset.export("xlsx"),
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        file_url = save_temp_file(file, request)

        return Response({"file_url": file_url})

    def _get_import_export_serializer(self, *args, **kwargs):
        if self.import_export_serializer_class:
            kwargs.setdefault("context", self.get_serializer_context())
            return self.import_export_serializer_class(*args, **kwargs)
        return self.get_serializer(*args, **kwargs)
