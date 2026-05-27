from django.urls import include, path
from rest_framework.routers import SimpleRouter

from attributes.views import (
    AttributeValueViewSet,
    AttributeViewSet,
    CategoryAttributeViewSet,
    VariantAttributeViewSet,
)

router = SimpleRouter()
router.register("attributes", AttributeViewSet)
router.register("attribute-values", AttributeValueViewSet)
router.register("category-attributes", CategoryAttributeViewSet)
router.register("variant-attributes", VariantAttributeViewSet)

urlpatterns = [
    path("", include(router.urls)),
]
