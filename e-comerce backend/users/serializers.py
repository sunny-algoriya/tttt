from rest_flex_fields import FlexFieldsModelSerializer
from django.contrib.auth.models import Group
from rest_framework import serializers

from users.models import User

class UserSerializer(FlexFieldsModelSerializer):

    class Meta:
        model = User
        fields = (
            "id",
            "first_name",
            "last_name",
            "full_name",
            "email",
            "mobile_no",
            "avatar",
            "is_active",
            "groups",
            "reports_to",
            "is_superuser",
            "password",
            "level",
        )
        extra_kwargs = {"password": {"write_only": True}}
        expandable_fields = {
            "groups": ("users.GroupShortSerializer", {"many": True}),
            "reports_to": "users.UserShortSerializer",
        }
        
    def create(self, validated_data):
        groups = validated_data.pop("groups", [])

        user = User.objects.create_user(**validated_data)
        if not user.is_superuser:
            user.groups.set(groups)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        groups = validated_data.pop("groups", [])
        user = super().update(instance, validated_data)
        if password:
            user.set_password(password)
            user.save()
        if not user.is_superuser:
            user.groups.set(groups)
        else:
            user.groups.clear()
        return user


class UserShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = User
        fields = ("id", "full_name", "email", "avatar", "level")

class GroupSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Group
        fields = ("id", "name", "permissions")


class GroupShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Group
        fields = ("id", "name")

