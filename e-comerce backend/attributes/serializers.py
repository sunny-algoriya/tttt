from rest_flex_fields import FlexFieldsModelSerializer

from attributes.models import Attribute, AttributeValue, CategoryAttribute, VariantAttribute


class AttributeSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Attribute
        fields = ("id", "name")


class AttributeShortSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = Attribute
        fields = ("id", "name")


class AttributeValueSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = AttributeValue
        fields = ("id", "attribute", "value")
        expandable_fields = {
            "attribute": "attributes.AttributeShortSerializer",
        }


class CategoryAttributeSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = CategoryAttribute
        fields = ("id", "category", "attribute")
        expandable_fields = {
            "category": "catalog.CategoryShortSerializer",
            "attribute": "attributes.AttributeShortSerializer",
        }


class VariantAttributeSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = VariantAttribute
        fields = ("id", "variant", "attribute", "value")
        expandable_fields = {
            "variant": "catalog.ProductVariantSerializer",
            "attribute": "attributes.AttributeShortSerializer",
            "value": "attributes.AttributeValueSerializer",
        }
