from rest_framework import serializers

from .models import Account


class AccountSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    logo = serializers.ImageField(required=False, allow_null=True, use_url=True)

    class Meta:
        model = Account
        fields = [
            "id",
            "user",
            "name",
            "account_type",
            "credit_limit",
            "statement_day",
            "due_days",
            "logo",
            "is_default",
            "is_mine",
        ]
        read_only_fields = ["id", "user"]

    def validate_statement_day(self, value):
        if value is None:
            return value
        if value < 1 or value > 31:
            raise serializers.ValidationError("statement_day must be between 1 and 31.")
        return value

    def validate(self, attrs):
        account_type = attrs.get(
            "account_type", getattr(self.instance, "account_type", None)
        )
        credit_limit = attrs.get(
            "credit_limit", getattr(self.instance, "credit_limit", None)
        )
        if account_type != "credit_card" and credit_limit is not None:
            raise serializers.ValidationError(
                {"credit_limit": "credit_limit only applies to credit_card accounts."}
            )
        return attrs
