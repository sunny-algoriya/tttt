from core.viewsets import BaseModelViewSet

from orders.models import Order, OrderItem
from orders.serializers import OrderItemSerializer, OrderSerializer


class OrderViewSet(BaseModelViewSet):
    queryset = Order.objects.select_related("user")
    serializer_class = OrderSerializer
    search_fields = ("id", "user__email", "status")
    filterset_fields = ("status", "user")
    ordering = "-id"


class OrderItemViewSet(BaseModelViewSet):
    queryset = OrderItem.objects.select_related("order", "variant", "variant__product")
    serializer_class = OrderItemSerializer
    search_fields = ("order__id", "variant__sku")
    filterset_fields = ("order", "variant")
    ordering = "-id"
