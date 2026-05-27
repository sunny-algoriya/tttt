from core.viewsets import BaseModelViewSet

from cart.models import Cart, CartItem
from cart.serializers import CartItemSerializer, CartSerializer


class CartViewSet(BaseModelViewSet):
    queryset = Cart.objects.select_related("user")
    serializer_class = CartSerializer
    search_fields = ("id", "session_id", "user__email")
    filterset_fields = ("user", "session_id")
    ordering = "-id"


class CartItemViewSet(BaseModelViewSet):
    queryset = CartItem.objects.select_related("cart", "variant", "variant__product")
    serializer_class = CartItemSerializer
    search_fields = ("cart__id", "variant__sku")
    filterset_fields = ("cart", "variant")
    ordering = "-id"
