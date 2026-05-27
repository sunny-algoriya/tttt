from django.urls import include, path
from rest_framework.routers import SimpleRouter

from settings_app.views import SiteSettingViewSet

router = SimpleRouter()
router.register("site-settings", SiteSettingViewSet, basename="site-settings")

urlpatterns = [
    path("", include(router.urls)),
]
