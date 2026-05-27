from core.viewsets import BaseModelViewSet

from catalog.models import Brand, Category, Product, ProductImage, ProductVariant
from catalog.serializers import (
    BrandSerializer,
    CategorySerializer,
    ProductImageSerializer,
    ProductSerializer,
    ProductVariantSerializer,
    ProductListSerializer, ProductGroupedSerializer
)
from rest_framework.permissions import AllowAny

from rest_framework import status
from rest_framework.viewsets import ReadOnlyModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404

from catalog.storefront_filters import (
    apply_attribute_filters,
    apply_category_filter,
    apply_price_filter,
    apply_sort,
    base_storefront_variants,
    build_shop_filters_payload,
)



class CategoryViewSet(BaseModelViewSet):
    authentication_classes = []   # disable authentication completely
    permission_classes = [AllowAny]  # allow all requests
    queryset = Category.objects.select_related("parent")
    serializer_class = CategorySerializer
    search_fields = ("name", "slug")
    filterset_fields = ("is_active", "parent")
    ordering = "-id"


class BrandViewSet(BaseModelViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    search_fields = ("name", "slug")
    ordering = "-id"


class ProductViewSet(BaseModelViewSet):
    authentication_classes = []   # disable authentication completely
    permission_classes = [AllowAny]  # allow all requests
    queryset = Product.objects.select_related("brand").prefetch_related("categories")
    serializer_class = ProductSerializer
    search_fields = ("name", "slug", "description")
    filterset_fields = ("is_active", "brand", "categories")
    ordering = "-id"

class ProductVariantViewSet(BaseModelViewSet):
    queryset = ProductVariant.objects.select_related("product")
    serializer_class = ProductVariantSerializer
    search_fields = ("sku", "product__name")
    filterset_fields = ("is_active", "product")
    ordering = "-id"


class ProductImageViewSet(BaseModelViewSet):
    queryset = ProductImage.objects.select_related("variant", "variant__product")
    serializer_class = ProductImageSerializer
    search_fields = ("variant__sku",)
    filterset_fields = ("variant",)
    ordering = "-id"


class StorefrontProductViewSet(ReadOnlyModelViewSet):
    authentication_classes = []   # disable authentication completely
    permission_classes = [AllowAny]  # allow all requests
    queryset = ProductVariant.objects.none()

    def list(self, request):
        qs = base_storefront_variants().select_related(
            "product", "product__brand"
        ).prefetch_related(
            Prefetch("images", queryset=ProductImage.objects.all()),
            "variant_attributes__attribute",
            "variant_attributes__value",
        )

        qs = apply_category_filter(qs, request.query_params.get("category"))
        qs = apply_price_filter(
            qs,
            request.query_params.get("min_price"),
            request.query_params.get("max_price"),
        )
        qs = apply_attribute_filters(qs, request.query_params)
        qs = apply_sort(qs, request.query_params.get("sort"))
        qs = qs.distinct()

        return Response(ProductListSerializer(qs, many=True).data)

    @action(detail=False, methods=["get"], url_path="filters")
    def shop_filters(self, request):
        payload = build_shop_filters_payload(
            request.query_params.get("category"),
            request.query_params,
        )
        return Response(payload)

    @action(detail=False, methods=["get"], url_path="grouped")
    def grouped(self, request):
        qs = Product.objects.filter(is_active=True).prefetch_related(
            "variants__images",
            "variants__variant_attributes__attribute",
            "variants__variant_attributes__value",
        )

        category_slug = request.query_params.get("category")

        if category_slug:
            try:
                category = Category.objects.get(slug=category_slug)
                qs = qs.filter(
                    categories__in=category.get_descendants(include_self=True)
                )
            except Category.DoesNotExist:
                qs = qs.none()

        qs = qs.distinct()

        return Response(ProductGroupedSerializer(qs, many=True).data)

    @action(detail=False, methods=["get"], url_path="detail")
    def product_detail(self, request):
        slug = request.query_params.get("slug")
        if not slug:
            return Response(
                {"detail": "Query parameter 'slug' is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        product = get_object_or_404(
            Product.objects.filter(is_active=True).prefetch_related(
                Prefetch(
                    "variants",
                    queryset=ProductVariant.objects.filter(is_active=True)
                    .prefetch_related(
                        Prefetch("images", queryset=ProductImage.objects.all()),
                        "variant_attributes__attribute",
                        "variant_attributes__value",
                    )
                    .order_by("id"),
                ),
            ),
            slug=slug,
        )

        payload = ProductGroupedSerializer(product).data
        variants = payload.get("variants") or []
        selected_variant_id = None
        variant_param = request.query_params.get("variant")

        if variant_param:
            try:
                selected_variant_id = int(variant_param)
            except (TypeError, ValueError):
                return Response(
                    {"detail": "Invalid variant id."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not any(v["id"] == selected_variant_id for v in variants):
                return Response(
                    {"detail": "Variant not found for this product."},
                    status=status.HTTP_404_NOT_FOUND,
                )
        elif variants:
            selected_variant_id = variants[0]["id"]

        payload["selected_variant_id"] = selected_variant_id
        return Response(payload)
