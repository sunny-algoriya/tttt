from rest_framework import serializers

from text_utils import normalize_name

from .models import Person


class PersonSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    avatar = serializers.ImageField(required=False, allow_null=True, use_url=True)

    class Meta:
        model = Person
        fields = ["id", "user", "name", "avatar"]
        read_only_fields = ["id", "user"]

    def validate_name(self, value: str) -> str:
        return normalize_name(value)
