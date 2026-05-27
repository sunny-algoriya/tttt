from django.contrib import admin
from django.db.models import Sum
from .models import Transaction, TransactionItem, TransactionParticipant, Split, SplitItem


# 🔥 Inline for items
class TransactionItemInline(admin.TabularInline):
    model = TransactionItem
    extra = 1

    autocomplete_fields = ["category", "subcategory",  "shared_with"]

    fields = (
        "name",
        "category",
        "subcategory",
        "amount",
        "shared_with",
    )


class TransactionParticipantInline(admin.TabularInline):
    model = TransactionParticipant
    extra = 0
    autocomplete_fields = ["person"]


class SplitInline(admin.StackedInline):
    model = Split
    extra = 0
    max_num = 1


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "txn_date",
        "account",
        "txn_type",
        "amount",
    )

    list_filter = (
        "txn_type",
        "account",
        "txn_date",
    )

    search_fields = [
        "description",
        "ref_no",
    ]  # must exist (you already have it)

    date_hierarchy = "txn_date"

    inlines = [TransactionItemInline, TransactionParticipantInline, SplitInline]

    ordering = ("-txn_date", "-id")

    autocomplete_fields = ["account", "user"]

@admin.register(TransactionItem)
class TransactionItemAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "transaction",
        "name",
        "category",
        "subcategory",
        "person",
        "amount",
    )

    list_filter = (
        "category",
        "subcategory",
    )

    search_fields = [
        "name",
        "transaction__description",
    ]

    autocomplete_fields = [
        "transaction",
        "category",
        "subcategory",
        "person",
    ]


@admin.register(TransactionParticipant)
class TransactionParticipantAdmin(admin.ModelAdmin):
    list_display = ("id", "transaction", "person")
    search_fields = ["transaction__description", "person__name", "transaction__ref_no"]
    autocomplete_fields = ["transaction", "person"]


class SplitItemInline(admin.TabularInline):
    model = SplitItem
    extra = 0
    autocomplete_fields = ["person"]
    fields = ("person", "amount")


@admin.register(Split)
class SplitAdmin(admin.ModelAdmin):
    list_display = ("id", "transaction", "created_at")
    search_fields = ["transaction__description", "transaction__ref_no"]
    autocomplete_fields = ["transaction"]
    inlines = [SplitItemInline]


@admin.register(SplitItem)
class SplitItemAdmin(admin.ModelAdmin):
    list_display = ("id", "split", "person", "amount")
    search_fields = ["split__transaction__description", "person__name"]
    autocomplete_fields = ["split", "person"]