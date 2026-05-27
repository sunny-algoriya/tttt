from django import forms
from django.contrib import admin

from cms.models import (
    ContentPage,
    FooterColumn,
    FooterLink,
    HeroPromoCard,
    HeroSlide,
    HomePromoBanner,
)


class ContentPageAdminForm(forms.ModelForm):
    class Meta:
        model = ContentPage
        fields = "__all__"
        widgets = {
            "body": forms.Textarea(
                attrs={
                    "rows": 24,
                    "class": "vLargeTextField cms-html-editor",
                }
            ),
        }


@admin.register(ContentPage)
class ContentPageAdmin(admin.ModelAdmin):
    form = ContentPageAdminForm
    list_display = ("title", "slug", "is_published", "updated_at")
    list_filter = ("is_published",)
    search_fields = ("title", "slug")
    prepopulated_fields = {"slug": ("title",)}
    ordering = ("title",)

    class Media:
        js = (
            "https://cdn.ckeditor.com/4.22.1/standard/ckeditor.js",
            "cms/admin/ckeditor-init.js",
        )


class FooterLinkInline(admin.TabularInline):
    model = FooterLink
    extra = 1
    fields = (
        "label",
        "page",
        "external_url",
        "open_in_new_tab",
        "sort_order",
        "is_active",
    )
    autocomplete_fields = ("page",)


@admin.register(FooterColumn)
class FooterColumnAdmin(admin.ModelAdmin):
    list_display = ("title", "sort_order", "is_active")
    list_editable = ("sort_order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("title",)
    ordering = ("sort_order", "title")
    inlines = [FooterLinkInline]


@admin.register(HeroSlide)
class HeroSlideAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "sort_order",
        "is_active",
        "discount_percent",
        "created_at",
    )
    list_editable = ("sort_order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("title", "description")
    ordering = ("sort_order", "-id")


@admin.register(HomePromoBanner)
class HomePromoBannerAdmin(admin.ModelAdmin):
    list_display = (
        "headline",
        "layout",
        "accent_color",
        "sort_order",
        "is_active",
    )
    list_editable = ("sort_order", "is_active")
    list_filter = ("layout", "is_active", "accent_color")
    search_fields = ("eyebrow", "headline", "description")
    ordering = ("sort_order", "-id")


@admin.register(HeroPromoCard)
class HeroPromoCardAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "price",
        "compare_price",
        "sort_order",
        "is_active",
        "created_at",
    )
    list_editable = ("sort_order", "is_active")
    list_filter = ("is_active",)
    search_fields = ("title", "subtitle")
    ordering = ("sort_order", "-id")
