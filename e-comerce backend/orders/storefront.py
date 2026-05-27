from django.db.models import Prefetch
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import ProductImage
from rest_framework_simplejwt.authentication import JWTAuthentication

from core.authentication import OptionalJWTAuthentication
from orders.models import BillingAddress, Order, OrderItem
from orders.serializers import (
    AddressInputSerializer,
    BillingAddressSerializer,
    OrderItemSerializer,
    OrderSerializer,
)


class StorefrontOrderListView(APIView):
    authentication_classes = [OptionalJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = (
            Order.objects.filter(user=request.user)
            .select_related("billing_address", "shipping_address")
            .prefetch_related(
                Prefetch(
                    "items",
                    queryset=OrderItem.objects.select_related(
                        "variant", "variant__product"
                    ).prefetch_related(
                        Prefetch("variant__images", queryset=ProductImage.objects.all())
                    ),
                )
            )
            .order_by("-created_at")
        )
        data = OrderSerializer(
            orders,
            many=True,
            expand=[
                "billing_address",
                "shipping_address",
                "items",
                "items.variant",
                "items.variant.product",
            ],
        ).data
        return Response(data)


class StorefrontOrderDetailView(APIView):
    authentication_classes = [OptionalJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, order_id: int):
        try:
            order = (
                Order.objects.filter(user=request.user, pk=order_id)
                .select_related("billing_address", "shipping_address")
                .prefetch_related(
                    Prefetch(
                        "items",
                        queryset=OrderItem.objects.select_related(
                            "variant", "variant__product"
                        ).prefetch_related(
                            Prefetch(
                                "variant__images", queryset=ProductImage.objects.all()
                            )
                        ),
                    )
                )
                .get()
            )
        except Order.DoesNotExist:
            return Response(
                {"detail": "Order not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            OrderSerializer(
                order,
                expand=[
                    "billing_address",
                    "shipping_address",
                    "items",
                    "items.variant",
                    "items.variant.product",
                ],
            ).data
        )


class StorefrontAddressListCreateView(APIView):
    authentication_classes = [OptionalJWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        addresses = BillingAddress.objects.filter(
            user=request.user, is_saved=True
        ).order_by("-created_at")
        return Response(BillingAddressSerializer(addresses, many=True).data)

    def post(self, request):
        serializer = AddressInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = dict(serializer.validated_data)
        address_type = data.pop(
            "address_type", BillingAddress.AddressType.BILLING
        )
        if address_type not in BillingAddress.AddressType.values:
            address_type = BillingAddress.AddressType.BILLING

        address = BillingAddress.objects.create(
            user=request.user,
            address_type=address_type,
            is_saved=True,
            **data,
        )
        return Response(
            BillingAddressSerializer(address).data,
            status=status.HTTP_201_CREATED,
        )


class StorefrontAddressDetailView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def _get_address(self, request, address_id: int):
        try:
            return BillingAddress.objects.get(
                pk=address_id, user=request.user, is_saved=True
            )
        except BillingAddress.DoesNotExist:
            return None

    def patch(self, request, address_id: int):
        address = self._get_address(request, address_id)
        if not address:
            return Response(
                {"detail": "Address not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = AddressInputSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        for field, value in serializer.validated_data.items():
            setattr(address, field, value)
        address.save()

        return Response(BillingAddressSerializer(address).data)

    def delete(self, request, address_id: int):
        address = self._get_address(request, address_id)
        if not address:
            return Response(
                {"detail": "Address not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        address.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
