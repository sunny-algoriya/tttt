from django.contrib import admin

from attributes.models import Attribute, AttributeValue, CategoryAttribute, VariantAttribute


@admin.register(Attribute)
class AttributeAdmin(admin.ModelAdmin):
    list_display = ("id", "name")
    search_fields = ("name",)


@admin.register(AttributeValue)
class AttributeValueAdmin(admin.ModelAdmin):
    list_display = ("id", "attribute", "value")
    list_filter = ("attribute",)
    search_fields = ("value", "attribute__name")


@admin.register(CategoryAttribute)
class CategoryAttributeAdmin(admin.ModelAdmin):
    list_display = ("id", "category", "attribute")
    list_filter = ("category", "attribute")
    search_fields = ("category__name", "attribute__name")


@admin.register(VariantAttribute)
class VariantAttributeAdmin(admin.ModelAdmin):
    list_display = ("id", "variant", "attribute", "value")
    list_filter = ("attribute", "value")
    search_fields = ("variant__sku", "attribute__name", "value__value")
