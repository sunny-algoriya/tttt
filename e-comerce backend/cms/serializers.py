from rest_framework import serializers

from cms.models import (
    ContentPage,
    FooterColumn,
    FooterLink,
    HeroPromoCard,
    HeroSlide,
    HomePromoBanner,
)


def _absolute_media_url(serializer, image_field) -> str | None:
    if not image_field:
        return None
    request = serializer.context.get("request")
    url = image_field.url
    if request is not None:
        return request.build_absolute_uri(url)
    return url


class HeroSlideSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = HeroSlide
        fields = (
            "id",
            "title",
            "description",
            "discount_percent",
            "discount_label_line1",
            "discount_label_line2",
            "image",
            "button_text",
            "link_url",
            "sort_order",
        )

    def get_image(self, obj):
        return _absolute_media_url(self, obj.image)


class HeroPromoCardSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = HeroPromoCard
        fields = (
            "id",
            "title",
            "subtitle",
            "price",
            "compare_price",
            "image",
            "link_url",
            "sort_order",
        )

    def get_image(self, obj):
        return _absolute_media_url(self, obj.image)


class HomePromoBannerSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    class Meta:
        model = HomePromoBanner
        fields = (
            "id",
            "layout",
            "eyebrow",
            "headline",
            "headline_highlight",
            "description",
            "promo_line",
            "button_text",
            "link_url",
            "image",
            "background_color",
            "accent_color",
            "text_align",
            "image_align",
            "sort_order",
        )

    def get_image(self, obj):
        return _absolute_media_url(self, obj.image)


class ContentPageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContentPage
        fields = ("slug", "title", "body", "updated_at")


class FooterLinkSerializer(serializers.ModelSerializer):
    href = serializers.CharField(read_only=True)

    class Meta:
        model = FooterLink
        fields = ("id", "label", "href", "open_in_new_tab", "sort_order")


class FooterColumnSerializer(serializers.ModelSerializer):
    links = serializers.SerializerMethodField()

    class Meta:
        model = FooterColumn
        fields = ("id", "title", "sort_order", "links")

    def get_links(self, obj):
        links = obj.links.filter(is_active=True).select_related("page").order_by(
            "sort_order", "label"
        )
        return FooterLinkSerializer(links, many=True).data
