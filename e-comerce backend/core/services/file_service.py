from typing import Tuple, Any
from urllib.parse import urlparse

from django.apps import apps
from django.conf import settings
from django.core.files.storage import default_storage
from django.core.exceptions import FieldDoesNotExist, ValidationError


class FileService:
    @classmethod
    def upload_file(cls, file: Any, field: str, base_url: str) -> dict:
        app_label, model_name, file_field = cls._parse_field_string(field)
        model_file_field = cls._get_model_field(app_label, model_name, file_field)

        model_file_field.run_validators(file)

        file_path = cls._save_file(file, model_file_field.upload_to)
        file_url = f"{base_url.rstrip('/')}{default_storage.url(file_path)}"

        return {"file_url": file_url}

    @classmethod
    def delete_file(cls, file_url: str) -> None:
        file_name = cls.get_file_name(file_url)
        if not default_storage.exists(file_name):
            raise ValidationError("File does not exist")

        try:
            default_storage.delete(file_name)
        except Exception as e:
            raise Exception(f"Failed to delete file: {str(e)}")

    @staticmethod
    def get_file_name(file_url: str) -> str:
        path = urlparse(file_url).path
        return path.replace(settings.MEDIA_URL, "").lstrip("/")

    @staticmethod
    def get_file_url(file_name: str, base_url: str = None) -> str:
        if base_url:
            return f"{base_url.rstrip('/')}{default_storage.url(file_name)}"
        return default_storage.url(file_name)

    def _parse_field_string(field: str) -> Tuple[str, str, str]:
        try:
            app_label, model_name, file_field = field.split(".")
            return app_label, model_name, file_field
        except ValueError:
            raise ValidationError(
                "Invalid field format. Expected format: app_label.model_name.field_name"
            )

    def _get_model_field(app_label: str, model_name: str, file_field: str) -> Any:
        try:
            model = apps.get_model(app_label, model_name)
        except LookupError:
            raise ValidationError(f"Model {app_label}.{model_name} does not exist")

        try:
            return model._meta.get_field(file_field)
        except FieldDoesNotExist:
            raise ValidationError(
                f"Field {file_field} does not exist on model {model_name}"
            )

    def _save_file(file: Any, upload_to: str) -> str:
        try:
            file_name = f"{upload_to}/{default_storage.get_valid_name(file.name)}"
            file_path = default_storage.save(file_name, file)
            return file_path
        except Exception as e:
            raise Exception(f"Failed to save file: {str(e)}")
