from django.urls import path, include
from rest_framework.routers import SimpleRouter

from core.views.files import FileUploadView, FileDeleteView

router = SimpleRouter()


urlpatterns = [
    path("", include(router.urls)),
    path("file-upload/", FileUploadView.as_view(), name="file-upload"),
    path("file-delete/", FileDeleteView.as_view(), name="file-delete"),
]
