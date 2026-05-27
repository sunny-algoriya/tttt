from django.urls import path

from cms.storefront import (
    StorefrontFooterView,
    StorefrontHeroView,
    StorefrontPageDetailView,
)

urlpatterns = [
    path("storefront/hero/", StorefrontHeroView.as_view(), name="storefront-hero"),
    path(
        "storefront/footer/",
        StorefrontFooterView.as_view(),
        name="storefront-footer",
    ),
    path(
        "storefront/pages/<slug:slug>/",
        StorefrontPageDetailView.as_view(),
        name="storefront-page-detail",
    ),
]
