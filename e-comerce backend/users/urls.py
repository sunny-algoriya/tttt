from django.urls import path, include
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from rest_framework.routers import SimpleRouter

from users.views import UserViewSet, GroupViewSet, PermissionAPIView, GoogleLoginAPIView
from users.storefront import StorefrontProfileView

router = SimpleRouter()
router.register("users", UserViewSet)
router.register("groups", GroupViewSet)


urlpatterns = [
    path(
        "storefront/profile/",
        StorefrontProfileView.as_view(),
        name="storefront-profile",
    ),
    path("auth/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/google/", GoogleLoginAPIView.as_view(), name="google_login"),
    path("", include(router.urls)),
    path("permissions/", PermissionAPIView.as_view(), name="permissions"),
]
