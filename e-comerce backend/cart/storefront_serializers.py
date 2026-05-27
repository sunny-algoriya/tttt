from rest_framework import serializers

from cart.models import Cart, CartItem
from catalog.utils import format_variant_label
from orders.serializers import AddressInputSerializer


class StorefrontCartItemSerializer(serializers.ModelSerializer):
    variant_id = serializers.IntegerField(source="variant.id", read_only=True)
    product_name = serializers.CharField(source="variant.product.name", read_only=True)
    product_slug = serializers.CharField(source="variant.product.slug", read_only=True)
    sku = serializers.CharField(source="variant.sku", read_only=True)
    price = serializers.DecimalField(
        source="variant.price",
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )
    compare_price = serializers.DecimalField(
        source="variant.compare_price",
        max_digits=10,
        decimal_places=2,
        read_only=True,
        allow_null=True,
    )
    variant_label = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = (
            "id",
            "variant_id",
            "quantity",
            "product_name",
            "product_slug",
            "sku",
            "variant_label",
            "price",
            "compare_price",
            "image",
            "images",
        )

    def _variant_attributes(self, obj):
        return {
            a.attribute.name: a.value.value
            for a in obj.variant.variant_attributes.all()
        }

    def get_variant_label(self, obj):
        return format_variant_label(self._variant_attributes(obj), obj.variant.sku)

    def _image_urls(self, obj):
        return [img.image.url for img in obj.variant.images.all() if img.image]

    def get_image(self, obj):
        urls = self._image_urls(obj)
        return urls[0] if urls else None

    def get_images(self, obj):
        return self._image_urls(obj)


class StorefrontCartSerializer(serializers.ModelSerializer):
    items = StorefrontCartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ("id", "session_id", "items", "created_at")


class StorefrontAddCartItemSerializer(serializers.Serializer):
    variant = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, default=1)


class StorefrontUpdateCartItemSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=0)


class StorefrontCheckoutSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(
        choices=["cod"],
        default="cod",
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    billing_address = AddressInputSerializer()
    shipping_address = AddressInputSerializer(required=False, allow_null=True)
    status = serializers.CharField(max_length=50, required=False, default="pending")
