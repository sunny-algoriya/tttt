from django.core.files.storage import default_storage
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.request import Request
from django.utils import timezone


def get_row_errors(serializer):
    row_errors = []
    for index, error in enumerate(serializer.errors):
        if error:
            row_errors.append({"row_no": index + 2, "errors": error})
    return row_errors


def save_temp_file(file: SimpleUploadedFile, request: Request | None = None):
    date_str = timezone.now().strftime("%Y-%m-%d")
    dir_path = f"temp/{date_str}"
    file_name = default_storage.save(f"{dir_path}/{file.name}", file)
    file_url = default_storage.url(file_name)

    if request:
        return request.build_absolute_uri(file_url)
    return file_url


def delete_directory(dir_path: str):
    """
    Delete a directory recursively.
    """

    if not default_storage.exists(dir_path):
        return

    directories, files = default_storage.listdir(dir_path)
    for file in files:
        default_storage.delete(f"{dir_path}/{file}")
    for directory in directories:
        delete_directory(f"{dir_path}/{directory}")
    default_storage.delete(dir_path)
