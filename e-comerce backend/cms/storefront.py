from django.shortcuts import get_object_or_404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from cms.models import (
    ContentPage,
    FooterColumn,
    HeroPromoCard,
    HeroSlide,
    HomePromoBanner,
)
from cms.serializers import (
    ContentPageSerializer,
    FooterColumnSerializer,
    HeroPromoCardSerializer,
    HeroSlideSerializer,
    HomePromoBannerSerializer,
)


class StorefrontHeroView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        slides = HeroSlide.objects.filter(is_active=True).order_by(
            "sort_order", "-id"
        )
        promo_cards = HeroPromoCard.objects.filter(is_active=True).order_by(
            "sort_order", "-id"
        )[:2]
        promo_banners = HomePromoBanner.objects.filter(is_active=True).order_by(
            "sort_order", "-id"
        )

        return Response(
            {
                "slides": HeroSlideSerializer(
                    slides, many=True, context={"request": request}
                ).data,
                "promo_cards": HeroPromoCardSerializer(
                    promo_cards, many=True, context={"request": request}
                ).data,
                "promo_banners": HomePromoBannerSerializer(
                    promo_banners, many=True, context={"request": request}
                ).data,
            }
        )


class StorefrontFooterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        columns = FooterColumn.objects.filter(is_active=True).prefetch_related(
            "links__page"
        ).order_by("sort_order", "title")
        return Response(
            {
                "columns": FooterColumnSerializer(columns, many=True).data,
            }
        )


class StorefrontPageDetailView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request, slug):
        page = get_object_or_404(ContentPage, slug=slug, is_published=True)
        return Response(ContentPageSerializer(page).data)
