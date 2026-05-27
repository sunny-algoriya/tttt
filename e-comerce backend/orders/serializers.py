from rest_flex_fields import FlexFieldsModelSerializer
from rest_framework import serializers

from orders.models import BillingAddress, Order, OrderItem


class BillingAddressSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = BillingAddress
        fields = (
            "id",
            "address_type",
            "first_name",
            "last_name",
            "company_name",
            "email",
            "phone",
            "country",
            "city",
            "address_line1",
            "address_line2",
            "postal_code",
            "created_at",
        )


class AddressInputSerializer(serializers.Serializer):
    address_type = serializers.ChoiceField(
        choices=BillingAddress.AddressType.choices,
        required=False,
        default=BillingAddress.AddressType.BILLING,
    )
    first_name = serializers.CharField(max_length=100)
    last_name = serializers.CharField(max_length=100)
    company_name = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=""
    )
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=20)
    country = serializers.CharField(max_length=100)
    city = serializers.CharField(max_length=100)
    address_line1 = serializers.CharField(max_length=255)
    address_line2 = serializers.CharField(
        max_length=255, required=False, allow_blank=True, default=""
    )
    postal_code = serializers.CharField(
        max_length=20, required=False, allow_blank=True, default=""
    )


class OrderSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Order
        fields = (
            "id",
            "user",
            "total_amount",
            "status",
            "payment_method",
            "notes",
            "billing_address",
            "shipping_address",
            "created_at",
        )
        expandable_fields = {
            "user": "users.UserShortSerializer",
            "billing_address": "orders.BillingAddressSerializer",
            "shipping_address": "orders.BillingAddressSerializer",
            "items": ("orders.OrderItemSerializer", {"many": True}),
        }


class OrderShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Order
        fields = (
            "id",
            "status",
            "total_amount",
            "payment_method",
            "created_at",
        )


class OrderItemSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = OrderItem
        fields = ("id", "order", "variant", "quantity", "price")
        expandable_fields = {
            "order": "orders.OrderShortSerializer",
            "variant": "catalog.ProductVariantSerializer",
        }
