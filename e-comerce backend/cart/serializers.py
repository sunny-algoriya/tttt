from rest_flex_fields import FlexFieldsModelSerializer

from cart.models import Cart, CartItem


class CartSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Cart
        fields = ("id", "user", "session_id", "created_at")
        expandable_fields = {
            "user": "users.UserShortSerializer",
        }


class CartShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Cart
        fields = ("id", "session_id", "created_at")


class CartItemSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = CartItem
        fields = ("id", "cart", "variant", "quantity")
        expandable_fields = {
            "cart": "cart.CartShortSerializer",
            "variant": "catalog.ProductVariantSerializer",
        }
