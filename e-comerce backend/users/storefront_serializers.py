from rest_framework import serializers

from users.models import User


class StorefrontProfileSerializer(serializers.ModelSerializer):
    remove_avatar = serializers.CharField(
        write_only=True, required=False, allow_blank=True, default=""
    )

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "first_name",
            "last_name",
            "remove_avatar",
            "mobile_no",
            "avatar",
        )
        read_only_fields = ("id", "email")
        extra_kwargs = {
            "first_name": {"required": False},
            "last_name": {"required": False},
            "mobile_no": {"required": False, "allow_blank": True},
            "avatar": {"required": False, "allow_null": True},
        }

    def validate_remove_avatar(self, value):
        if not value:
            return False
        return str(value).lower() in ("1", "true", "yes")

    def update(self, instance, validated_data):
        remove_avatar = validated_data.pop("remove_avatar", False)
        if remove_avatar and instance.avatar:
            instance.avatar.delete(save=False)
            instance.avatar = None
            instance.save(update_fields=["avatar"])
        return super().update(instance, validated_data)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if instance.avatar:
            url = instance.avatar.url
            data["avatar"] = (
                request.build_absolute_uri(url) if request else url
            )
        else:
            data["avatar"] = None
        return data
