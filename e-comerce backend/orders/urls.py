from django.urls import include, path
from rest_framework.routers import SimpleRouter

from orders.storefront import (
    StorefrontAddressDetailView,
    StorefrontAddressListCreateView,
    StorefrontOrderDetailView,
    StorefrontOrderListView,
)
from orders.views import OrderItemViewSet, OrderViewSet

router = SimpleRouter()
router.register("orders", OrderViewSet)
router.register("order-items", OrderItemViewSet)

urlpatterns = [
    path("storefront/orders/", StorefrontOrderListView.as_view(), name="storefront-orders"),
    path(
        "storefront/orders/<int:order_id>/",
        StorefrontOrderDetailView.as_view(),
        name="storefront-order-detail",
    ),
    path(
        "storefront/addresses/",
        StorefrontAddressListCreateView.as_view(),
        name="storefront-addresses",
    ),
    path(
        "storefront/addresses/<int:address_id>/",
        StorefrontAddressDetailView.as_view(),
        name="storefront-address-detail",
    ),
    path("", include(router.urls)),
]
