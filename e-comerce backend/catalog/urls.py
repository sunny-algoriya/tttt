from django.urls import include, path
from rest_framework.routers import SimpleRouter

from catalog.views import (
    BrandViewSet,
    CategoryViewSet,
    ProductImageViewSet,
    ProductVariantViewSet,
    ProductViewSet,
    StorefrontProductViewSet,
)

router = SimpleRouter()
router.register("categories", CategoryViewSet)
router.register("brands", BrandViewSet)
router.register("products", ProductViewSet)
router.register("products_all", StorefrontProductViewSet, basename="storefront-products")
router.register("product-variants", ProductVariantViewSet)
router.register("product-images", ProductImageViewSet)
    
urlpatterns = [
    path("", include(router.urls)),
]
