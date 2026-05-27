from decimal import Decimal

from django.db import transaction
from django.db.models import Prefetch
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from core.authentication import OptionalJWTAuthentication

from cart.models import Cart, CartItem
from cart.storefront_serializers import (
    StorefrontAddCartItemSerializer,
    StorefrontCartSerializer,
    StorefrontCheckoutSerializer,
    StorefrontUpdateCartItemSerializer,
)
from catalog.models import ProductImage, ProductVariant
from catalog.utils import format_variant_label
from orders.models import BillingAddress, Order, OrderItem
from orders.serializers import OrderSerializer


def _create_address(
    user, data: dict, address_type: str, *, is_saved: bool = False
) -> BillingAddress:
    payload = dict(data)
    payload.pop("address_type", None)
    return BillingAddress.objects.create(
        user=user,
        address_type=address_type,
        is_saved=is_saved,
        **payload,
    )


def _get_session_id(request) -> str | None:
    return request.headers.get("X-Cart-Session") or request.query_params.get(
        "session_id"
    )


def _merge_carts(source: Cart, target: Cart) -> None:
    for item in source.items.select_related("variant"):
        existing = target.items.filter(variant_id=item.variant_id).first()
        if existing:
            existing.quantity += item.quantity
            existing.save(update_fields=["quantity"])
        else:
            CartItem.objects.create(
                cart=target,
                variant=item.variant,
                quantity=item.quantity,
            )


def get_or_create_storefront_cart(request) -> Cart:
    session_id = _get_session_id(request)
    user = request.user if request.user.is_authenticated else None

    if user:
        cart, _ = Cart.objects.get_or_create(user=user, defaults={})
        if session_id:
            guest_cart = (
                Cart.objects.filter(session_id=session_id, user__isnull=True)
                .prefetch_related("items")
                .first()
            )
            if guest_cart and guest_cart.id != cart.id:
                _merge_carts(guest_cart, cart)
                guest_cart.delete()
        return cart

    if not session_id:
        raise ValueError("Cart session is required for guest users.")

    cart = Cart.objects.filter(session_id=session_id, user__isnull=True).first()
    if cart:
        return cart

    return Cart.objects.create(session_id=session_id, user=None)


def _cart_queryset():
    return Cart.objects.prefetch_related(
        Prefetch(
            "items",
            queryset=CartItem.objects.select_related(
                "variant",
                "variant__product",
            ).prefetch_related(
                Prefetch("variant__images", queryset=ProductImage.objects.all()),
                "variant__variant_attributes__attribute",
                "variant__variant_attributes__value",
            ),
        )
    )


class StorefrontCartView(APIView):
    authentication_classes = [OptionalJWTAuthentication]
    permission_classes = [AllowAny]

    def get(self, request):
        try:
            cart = get_or_create_storefront_cart(request)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        cart = _cart_queryset().get(pk=cart.pk)
        return Response(StorefrontCartSerializer(cart).data)


class StorefrontCartItemView(APIView):
    authentication_classes = [OptionalJWTAuthentication]
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = StorefrontAddCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            cart = get_or_create_storefront_cart(request)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        variant = ProductVariant.objects.filter(
            id=serializer.validated_data["variant"],
            is_active=True,
            product__is_active=True,
        ).first()
        if not variant:
            return Response(
                {"detail": "Product variant not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        quantity = serializer.validated_data["quantity"]
        line, created = CartItem.objects.get_or_create(
            cart=cart,
            variant=variant,
            defaults={"quantity": quantity},
        )
        if not created:
            line.quantity += quantity
            line.save(update_fields=["quantity"])

        cart = _cart_queryset().get(pk=cart.pk)
        return Response(
            StorefrontCartSerializer(cart).data,
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request, item_id: int):
        serializer = StorefrontUpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            cart = get_or_create_storefront_cart(request)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        line = cart.items.filter(id=item_id).first()
        if not line:
            return Response(
                {"detail": "Cart item not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        quantity = serializer.validated_data["quantity"]
        if quantity < 1:
            line.delete()
        else:
            line.quantity = quantity
            line.save(update_fields=["quantity"])

        cart = _cart_queryset().get(pk=cart.pk)
        return Response(StorefrontCartSerializer(cart).data)

    def delete(self, request, item_id: int):
        try:
            cart = get_or_create_storefront_cart(request)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        deleted, _ = cart.items.filter(id=item_id).delete()
        if not deleted:
            return Response(
                {"detail": "Cart item not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        cart = _cart_queryset().get(pk=cart.pk)
        return Response(StorefrontCartSerializer(cart).data)


class StorefrontCartClearView(APIView):
    authentication_classes = [OptionalJWTAuthentication]
    permission_classes = [AllowAny]

    def post(self, request):
        try:
            cart = get_or_create_storefront_cart(request)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        cart.items.all().delete()
        return Response(StorefrontCartSerializer(cart).data)


class StorefrontCheckoutView(APIView):
    authentication_classes = [OptionalJWTAuthentication]
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = StorefrontCheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = (
            Cart.objects.filter(user=request.user)
            .prefetch_related("items__variant")
            .first()
        )
        if not cart or not cart.items.exists():
            return Response(
                {"detail": "Your cart is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        total = Decimal("0")
        order_items = []
        for line in cart.items.all():
            if not line.variant.is_active or not line.variant.product.is_active:
                return Response(
                    {"detail": f"{line.variant.sku} is no longer available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            line_total = line.variant.price * line.quantity
            total += line_total
            order_items.append((line, line.variant.price))

        billing_data = serializer.validated_data["billing_address"]
        shipping_data = serializer.validated_data.get("shipping_address")

        billing_address = _create_address(
            request.user,
            billing_data,
            BillingAddress.AddressType.BILLING,
            is_saved=False,
        )
        if shipping_data:
            shipping_address = _create_address(
                request.user,
                shipping_data,
                BillingAddress.AddressType.SHIPPING,
                is_saved=False,
            )
        else:
            shipping_address = billing_address

        payment_method = serializer.validated_data.get(
            "payment_method", Order.PaymentMethod.COD
        )
        if payment_method != Order.PaymentMethod.COD:
            return Response(
                {"detail": "Only cash on delivery is available at this time."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = Order.objects.create(
            user=request.user,
            total_amount=total,
            status=serializer.validated_data.get("status", Order.Status.PENDING),
            payment_method=payment_method,
            notes=serializer.validated_data.get("notes", ""),
            billing_address=billing_address,
            shipping_address=shipping_address,
        )

        for line, price in order_items:
            OrderItem.objects.create(
                order=order,
                variant=line.variant,
                quantity=line.quantity,
                price=price,
            )

        cart.items.all().delete()

        order = (
            Order.objects.select_related("billing_address", "shipping_address")
            .prefetch_related("items")
            .get(pk=order.pk)
        )

        return Response(
            OrderSerializer(order, expand=["billing_address", "shipping_address"]).data,
            status=status.HTTP_201_CREATED,
        )
