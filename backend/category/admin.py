from django.contrib import admin

from .models import Category,SubCategory


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "user", "created_at")
    list_filter = ("created_at",)
    search_fields = ("name", "user__email", "user__username")

@admin.register(SubCategory)
class SubCategoryAdmin(admin.ModelAdmin):
    search_fields = ["name"]  # REQUIRED
    list_display = ["name", "category"]
    autocomplete_fields = ["category"]