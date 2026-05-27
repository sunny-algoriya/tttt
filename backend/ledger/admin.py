from django.contrib import admin

from .models import LedgerEntry


@admin.register(LedgerEntry)
class LedgerEntryAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "user",
        "account",
        "transaction",
        "entry_type",
        "amount",
        "created_at",
    )
    list_filter = (
        "entry_type",
        "account",
        "created_at",
    )
    search_fields = (
        "user__email",
        "account__name",
        "transaction__description",
        "transaction__ref_no",
    )
    autocomplete_fields = ["user", "account", "transaction"]
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
    readonly_fields = ("created_at",)
