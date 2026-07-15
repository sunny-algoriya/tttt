from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework.permissions import AllowAny
import requests
from django.contrib.auth.models import Group, Permission
from django.conf import settings
from rest_framework_simplejwt.tokens import RefreshToken

from users.models import User
from users.serializers import UserSerializer, GroupSerializer
from users.permissions import ActionPermissions
from core.viewsets import BaseModelViewSet
from users.utils import format_permissions, format_permissions_for_casl
from django_filters.rest_framework import DjangoFilterBackend

from core.views.mixins import HierarchyQuerySetMixin, OptionsMixin
from django.db.models import ProtectedError
from rest_framework.exceptions import APIException

class UserViewSet(BaseModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    option_label_field = "full_name"
    search_fields = ("first_name", "last_name", "email")
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['is_active']
    ordering = "-id"

    @action(detail=False, methods=["GET"], permission_classes=[IsAuthenticated])
    def me(self, request):
        serializer = self.get_serializer(request.user)
        permissions = Permission.objects.filter(
            group__in=request.user.groups.all()
        ).distinct()
        data = serializer.data
        data["permissions"] = format_permissions_for_casl(permissions)
        return Response(data)

    @action(detail=False, methods=["POST"], permission_classes=[AllowAny], authentication_classes=[])
    def register(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "message": "User registered successfully",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": self.get_serializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )
    
    def get_queryset(self):
        queryset = super().get_queryset()
        role = self.request.query_params.get('role')
        if role:
            queryset = queryset.filter(groups__name=role)
        return queryset


class GroupViewSet(BaseModelViewSet):
    queryset = Group.objects.all()
    serializer_class = GroupSerializer
    permission_classes = (ActionPermissions,)
    search_fields = ("name",)
    ordering = "-id"

    perms_map = {
        "list": ["core.manage_roles"],
        "retrieve": ["core.manage_roles"],
        "create": ["core.manage_roles"],
        "update": ["core.manage_roles"],
        "partial_update": ["core.manage_roles"],
        "destroy": ["core.manage_roles"],
    }


class PermissionAPIView(APIView):
    permission_classes = (IsAuthenticated,)
    EXCLUDED_MODELS = (
        "logentry",
        "permission",
        "contenttype",
        "session",
        "core",
        "accountmember",
        "group",
        "instance",
        "healthinsurance",
        "healthinsurancemember",
        "lifeinsurance",
        "lifeinsurancenominee",
        "lifeinsurancerider",
        "motorinsurance",
        "otherinsurance",
    )

    def get(self, request):
        permissions = Permission.objects.exclude(
            content_type__model__in=self.EXCLUDED_MODELS
        ).select_related("content_type")
        return Response(format_permissions(permissions))

class ConflictAPIException(APIException):
    status_code = 409  
    default_detail = "A conflict occurred while processing the request."
    default_code = "conflict"


    def perform_destroy(self, instance):
        try:
            super().perform_destroy(instance)
        except ProtectedError:
            raise ConflictAPIException(
                "Record cannot be deleted, it has related records."
            )


class GoogleLoginAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        id_token = request.data.get("id_token")
        if not id_token:
            raise APIException("id_token is required")

        try:
            token_info_response = requests.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": id_token},
                timeout=10,
            )
        except requests.RequestException as exc:
            raise APIException("Unable to verify Google token") from exc

        if token_info_response.status_code != 200:
            raise APIException("Invalid Google token")

        token_info = token_info_response.json()
        audience = token_info.get("aud")
        if audience != settings.GOOGLE_CLIENT_ID:
            raise APIException("Google token audience mismatch")

        email = token_info.get("email")
        if not email:
            raise APIException("Google account email is missing")

        given_name = token_info.get("given_name", "").strip()
        family_name = token_info.get("family_name", "").strip()
        full_name = token_info.get("name", "").strip()
        if not given_name and full_name:
            split_name = full_name.split(" ", 1)
            given_name = split_name[0]
            family_name = split_name[1] if len(split_name) > 1 else ""

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "first_name": given_name,
                "last_name": family_name,
            },
        )

        # Keep existing users synced with provider profile.
        updated_fields = []
        if given_name and user.first_name != given_name:
            user.first_name = given_name
            updated_fields.append("first_name")
        if family_name and user.last_name != family_name:
            user.last_name = family_name
            updated_fields.append("last_name")
        if updated_fields:
            user.save(update_fields=updated_fields)

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Login successful",
                "is_new_user": created,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
