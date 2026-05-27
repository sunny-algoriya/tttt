from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError, APIException
from rest_framework import status

from core.services.file_service import FileService


class FileUploadView(APIView):
    def post(self, request):
        if "file" not in request.FILES:
            raise ValidationError("No file provided in request")
        if "field" not in request.data:
            raise ValidationError("field parameter is required")

        try:
            result = FileService.upload_file(
                file=request.FILES.get("file"),
                field=request.data.get("field"),
                base_url=request.build_absolute_uri("/"),
            )
            return Response(result, status=status.HTTP_201_CREATED)
        except DjangoValidationError as e:
            raise ValidationError({"detail": e.messages})
        except Exception as e:
            raise APIException(e)


class FileDeleteView(APIView):
    def post(self, request):
        if "file_url" not in request.data:
            raise ValidationError({"detail": "file_url is required in request"})

        try:
            FileService.delete_file(request.data.get("file_url"))
            return Response({"message": "File deleted successfully"})
        except DjangoValidationError as e:
            raise ValidationError({"detail": e.messages})
        except Exception as e:
            raise APIException(str(e))
