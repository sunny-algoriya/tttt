from core.viewsets import BaseModelViewSet

from attributes.models import Attribute, AttributeValue, CategoryAttribute, VariantAttribute
from attributes.serializers import (
    AttributeSerializer,
    AttributeValueSerializer,
    CategoryAttributeSerializer,
    VariantAttributeSerializer,
)


class AttributeViewSet(BaseModelViewSet):
    queryset = Attribute.objects.all()
    serializer_class = AttributeSerializer
    search_fields = ("name",)
    ordering = "-id"


class AttributeValueViewSet(BaseModelViewSet):
    queryset = AttributeValue.objects.select_related("attribute")
    serializer_class = AttributeValueSerializer
    search_fields = ("value", "attribute__name")
    filterset_fields = ("attribute",)
    ordering = "-id"


class CategoryAttributeViewSet(BaseModelViewSet):
    queryset = CategoryAttribute.objects.select_related("category", "attribute")
    serializer_class = CategoryAttributeSerializer
    search_fields = ("category__name", "attribute__name")
    filterset_fields = ("category", "attribute")
    ordering = "-id"


class VariantAttributeViewSet(BaseModelViewSet):
    queryset = VariantAttribute.objects.select_related("variant", "attribute", "value")
    serializer_class = VariantAttributeSerializer
    search_fields = ("variant__sku", "attribute__name", "value__value")
    filterset_fields = ("variant", "attribute", "value")
    ordering = "-id"
