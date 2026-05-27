from django.db.models import Count, Max, Min, Q
from django.utils.text import slugify

from attributes.models import Attribute, AttributeValue, CategoryAttribute, VariantAttribute
from catalog.models import Category, ProductVariant


def parse_attribute_filters(query_params) -> dict[str, list[str]]:
    """Query keys: attr_<slug>=<value> (repeatable for OR within one attribute)."""
    filters: dict[str, list[str]] = {}
    for key in query_params:
        if not key.startswith("attr_"):
            continue
        raw_name = key[5:].strip()
        if not raw_name:
            continue
        values = [v for v in query_params.getlist(key) if v]
        if values:
            filters[raw_name] = values
    return filters


def resolve_attribute_name(attr_key: str) -> str | None:
    """Map attr_Color or attr_color to Attribute.name."""
    if not attr_key:
        return None
    candidates = Attribute.objects.filter(
        Q(name__iexact=attr_key)
        | Q(name__iexact=attr_key.replace("_", " "))
    )
    if candidates.exists():
        return candidates.first().name
    slug_key = slugify(attr_key)
    for attr in Attribute.objects.all():
        if slugify(attr.name) == slug_key:
            return attr.name
    return attr_key.replace("_", " ")


def apply_category_filter(qs, category_slug: str | None):
    if not category_slug:
        return qs
    try:
        category = Category.objects.get(slug=category_slug, is_active=True)
    except Category.DoesNotExist:
        return qs.none()
    return qs.filter(
        product__categories__in=category.get_descendants(include_self=True)
    ).distinct()


def apply_price_filter(qs, min_price, max_price):
    if min_price is not None and min_price != "":
        try:
            qs = qs.filter(price__gte=min_price)
        except (TypeError, ValueError):
            pass
    if max_price is not None and max_price != "":
        try:
            qs = qs.filter(price__lte=max_price)
        except (TypeError, ValueError):
            pass
    return qs


def apply_attribute_filters(qs, query_params):
    parsed = parse_attribute_filters(query_params)
    for attr_key, values in parsed.items():
        attr_name = resolve_attribute_name(attr_key)
        if not attr_name or not values:
            continue
        qs = qs.filter(
            variant_attributes__attribute__name=attr_name,
            variant_attributes__value__value__in=values,
        ).distinct()
    return qs


def apply_sort(qs, sort: str | None):
    if sort == "price_asc":
        return qs.order_by("price", "id")
    if sort == "price_desc":
        return qs.order_by("-price", "id")
    if sort == "name":
        return qs.order_by("product__name", "id")
    return qs.order_by("-product__created_at", "id")


def base_storefront_variants():
    return ProductVariant.objects.filter(
        is_active=True,
        product__is_active=True,
    )


def get_filterable_attribute_ids(category: Category | None) -> list[int]:
    if category:
        category_ids = category.get_ancestors(include_self=True).values_list("id", flat=True)
        return list(
            CategoryAttribute.objects.filter(category_id__in=category_ids)
            .values_list("attribute_id", flat=True)
            .distinct()
        )
    return list(
        VariantAttribute.objects.filter(
            variant__is_active=True,
            variant__product__is_active=True,
        )
        .values_list("attribute_id", flat=True)
        .distinct()
    )


def build_shop_filters_payload(category_slug: str | None, query_params) -> dict:
    scoped_qs = apply_category_filter(base_storefront_variants(), category_slug)
    category = None
    if category_slug:
        category = Category.objects.filter(slug=category_slug, is_active=True).first()

    price_stats = scoped_qs.aggregate(
        min_price=Min("price"),
        max_price=Max("price"),
    )

    top_categories = Category.objects.filter(is_active=True, parent__isnull=True).order_by(
        "name"
    )
    category_rows = []
    for cat in top_categories:
        cat_qs = apply_category_filter(base_storefront_variants(), cat.slug)
        count = cat_qs.values("product_id").distinct().count()
        if count > 0:
            category_rows.append(
                {
                    "id": cat.id,
                    "name": cat.name,
                    "slug": cat.slug,
                    "product_count": count,
                }
            )

    attr_ids = get_filterable_attribute_ids(category)
    attributes_payload = []

    for attr in Attribute.objects.filter(id__in=attr_ids).order_by("name"):
        value_rows = []
        values = AttributeValue.objects.filter(attribute=attr).order_by("value")
        for val in values:
            count = (
                scoped_qs.filter(
                    variant_attributes__attribute=attr,
                    variant_attributes__value=val,
                )
                .values("id")
                .distinct()
                .count()
            )
            if count > 0:
                value_rows.append(
                    {
                        "id": val.id,
                        "value": val.value,
                        "product_count": count,
                    }
                )
        if value_rows:
            attributes_payload.append(
                {
                    "id": attr.id,
                    "name": attr.name,
                    "slug": slugify(attr.name),
                    "values": value_rows,
                }
            )

    filtered_qs = apply_attribute_filters(
        apply_price_filter(
            scoped_qs,
            query_params.get("min_price"),
            query_params.get("max_price"),
        ),
        query_params,
    )

    return {
        "price": {
            "min": float(price_stats["min_price"]) if price_stats["min_price"] is not None else 0,
            "max": float(price_stats["max_price"]) if price_stats["max_price"] is not None else 0,
        },
        "categories": category_rows,
        "attributes": attributes_payload,
        "total_count": filtered_qs.count(),
    }
