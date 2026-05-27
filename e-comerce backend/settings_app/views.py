from core.viewsets import BaseModelViewSet

from settings_app.models import SiteSetting
from settings_app.serializers import SiteSettingSerializer
from rest_framework.permissions import AllowAny

class SiteSettingViewSet(BaseModelViewSet):
    authentication_classes = []   # disable authentication completely
    permission_classes = [AllowAny]  # allow all requests
    queryset = SiteSetting.objects.all()
    serializer_class = SiteSettingSerializer
    search_fields = ("site_name", "contact_email", "enquiry_email", "phone_number")
    filterset_fields = ("is_active",)
    ordering = "-id"
