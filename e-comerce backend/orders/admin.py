from django.contrib import admin

from orders.models import BillingAddress, Order, OrderItem


@admin.register(BillingAddress)
class BillingAddressAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "first_name",
        "last_name",
        "city",
        "country",
        "address_type",
        "user",
    )
    list_filter = ("address_type", "country")
    search_fields = ("first_name", "last_name", "email", "phone", "city")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "total_amount",
        "status",
        "payment_method",
        "created_at",
    )
    list_filter = ("status", "payment_method", "created_at")
    search_fields = ("id", "user__email")
    raw_id_fields = ("billing_address", "shipping_address")


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    list_display = ("id", "order", "variant", "quantity", "price")
    list_filter = ("order",)
    search_fields = ("order__id", "variant__sku")
