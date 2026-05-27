from django.urls import include, path
from rest_framework.routers import SimpleRouter

from cart.storefront import (
    StorefrontCartClearView,
    StorefrontCartItemView,
    StorefrontCartView,
    StorefrontCheckoutView,
)
from cart.views import CartItemViewSet, CartViewSet

router = SimpleRouter()
router.register("carts", CartViewSet)
router.register("cart-items", CartItemViewSet)

urlpatterns = [
    path("storefront/cart/", StorefrontCartView.as_view(), name="storefront-cart"),
    path(
        "storefront/cart/items/",
        StorefrontCartItemView.as_view(),
        name="storefront-cart-items",
    ),
    path(
        "storefront/cart/items/<int:item_id>/",
        StorefrontCartItemView.as_view(),
        name="storefront-cart-item-detail",
    ),
    path(
        "storefront/cart/clear/",
        StorefrontCartClearView.as_view(),
        name="storefront-cart-clear",
    ),
    path(
        "storefront/checkout/",
        StorefrontCheckoutView.as_view(),
        name="storefront-checkout",
    ),
    path("", include(router.urls)),
]
