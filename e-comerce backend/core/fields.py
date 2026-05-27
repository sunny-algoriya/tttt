from rest_framework.fields import CharField

from core.services.file_service import FileService


class SerializerFileURLField(CharField):
    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if value:
            return FileService.get_file_name(value)
        return value

    def to_representation(self, value):
        request = self.context.get("request")
        if value:
            return FileService.get_file_url(
                value,
                request.build_absolute_uri("/") if request else None,
            )
        return super().to_representation(value)
