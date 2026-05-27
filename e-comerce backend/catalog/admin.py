from django.contrib import admin

from catalog.models import Brand, Category, Product, ProductImage, ProductVariant


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "parent", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    fields = ("name", "slug", "image", "parent", "is_active")


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug")
    search_fields = ("name", "slug")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "slug", "brand", "is_active", "created_at")
    list_filter = ("is_active", "brand")
    search_fields = ("name", "slug", "description")
    filter_horizontal = ("categories",)


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "sku", "price", "stock", "is_active")
    list_filter = ("is_active",)
    search_fields = ("sku", "product__name")


@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):
    list_display = ("id", "variant", "image_preview")
    search_fields = ("variant__sku",)

    @admin.display(description="Preview")
    def image_preview(self, obj):
        if obj.image:
            return obj.image.url
        return "—"
