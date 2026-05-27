from rest_flex_fields import FlexFieldsModelSerializer
from rest_framework import serializers

from catalog.models import Brand, Category, Product, ProductImage, ProductVariant
from catalog.utils import format_variant_label


class CategorySerializer(FlexFieldsModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "parent", "is_active", "image")
        expandable_fields = {
            "parent": "catalog.CategoryShortSerializer",
        }

    def get_image(self, obj):
        if not obj.image:
            return None
        request = self.context.get("request")
        url = obj.image.url
        if request is not None:
            return request.build_absolute_uri(url)
        return url


class CategoryShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Category
        fields = ("id", "name", "slug")


class BrandSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Brand
        fields = ("id", "name", "slug")


class BrandShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Brand
        fields = ("id", "name", "slug")


class ProductSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Product
        fields = (
            "id",
            "name",
            "slug",
            "brand",
            "categories",
            "description",
            "is_active",
            "created_at",
        )
        expandable_fields = {
            "brand": "catalog.BrandShortSerializer",
            "categories": ("catalog.CategoryShortSerializer", {"many": True}),
        }


class ProductShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Product
        fields = ("id", "name", "slug")


class ProductVariantSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = ProductVariant
        fields = (
            "id",
            "product",
            "sku",
            "price",
            "compare_price",
            "stock",
            "is_active",
        )
        expandable_fields = {
            "product": "catalog.ProductShortSerializer",
        }


class ProductImageSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = ProductImage
        fields = ("id", "variant", "image")
        expandable_fields = {
            "variant": "catalog.ProductVariantSerializer",
        }


class ProductListSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source="product.name")
    product_slug = serializers.CharField(source="product.slug")
    brand = serializers.CharField(source="product.brand.name", default=None)
    variant_label = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    description = serializers.CharField(source="product.description")

    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "sku",
            "product_name",
            "product_slug",
            "brand",
            "variant_label",
            "price",
            "compare_price",
            "image",
            "description",
            "images",
        ]

    def _variant_attributes(self, obj):
        return {
            a.attribute.name: a.value.value
            for a in obj.variant_attributes.select_related("attribute", "value")
        }

    def get_variant_label(self, obj):
        return format_variant_label(self._variant_attributes(obj), obj.sku)

    def _image_urls(self, obj):
        return [img.image.url for img in obj.images.all() if img.image]

    def get_image(self, obj):
        urls = self._image_urls(obj)
        return urls[0] if urls else None

    def get_images(self, obj):
        return self._image_urls(obj)


class ProductGroupedSerializer(serializers.ModelSerializer):
    variants = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "description", "variants"]

    def get_variants(self, obj):
        data = []

        for v in obj.variants.filter(is_active=True).order_by("id"):
            attrs = {
                a.attribute.name: a.value.value
                for a in v.variant_attributes.select_related("attribute", "value")
            }
            image_urls = [img.image.url for img in v.images.all() if img.image]

            data.append({
                "id": v.id,
                "sku": v.sku,
                "price": str(v.price),
                "compare_price": str(v.compare_price) if v.compare_price is not None else None,
                "stock": v.stock,
                "variant_label": format_variant_label(attrs, v.sku),
                "image": image_urls[0] if image_urls else None,
                "images": image_urls,
                "attributes": attrs,
            })

        return data