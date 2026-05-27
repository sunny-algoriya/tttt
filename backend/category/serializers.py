from rest_framework import serializers

from text_utils import normalize_name

from .models import Category, SubCategory


class CategorySerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Category
        fields = [
            "id",
            "user",
            "name",
            "icon",
            "color",
            "isbackground",
            "created_at",
        ]
        read_only_fields = ["id", "user", "created_at"]

    def validate_name(self, value: str) -> str:
        return normalize_name(value)


class SubCategorySerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all())
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = SubCategory
        fields = [
            "id",
            "user",
            "category",
            "category_name",
            "name",
            "icon",
            "color",
            "isbackground",
            "created_at",
        ]
        read_only_fields = ["id", "user", "category_name", "created_at"]

    def validate_name(self, value: str) -> str:
        return normalize_name(value)

    def validate_category(self, category):
        request = self.context.get("request")
        if request is not None and category.user_id != request.user.id:
            raise serializers.ValidationError("Invalid category.")
        return category
