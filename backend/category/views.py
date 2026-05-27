from datetime import date
from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.db.models.functions import Lower
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from base_viewsets import BaseModelViewSet
from transactions.models import Transaction
from transactions.serializers import TransactionSerializer

from .models import Category, SubCategory
from .serializers import CategorySerializer, SubCategorySerializer


class CategoryViewSet(BaseModelViewSet):
    serializer_class = CategorySerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["name"]
    ordering_fields = ["name", "created_at"]

    def get_queryset(self):
        return Category.objects.filter(user=self.request.user).order_by(Lower("name"), "name")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=["get"], url_path="report")
    def report(self, request, pk=None):
        category = self.get_object()
        qp = request.query_params

        qs = (
            Transaction.objects.filter(user=request.user, items__category_id=category.id)
            .select_related("account", "paid_by")
            .prefetch_related(
                "items",
                "items__category",
                "items__subcategory",
                "items__person",
                "items__shared_with",
                "split__items",
                "split__items__person",
                "participants",
                "participants__person",
            )
            .distinct()
        )

        search = qp.get("search")
        if search:
            qs = qs.filter(Q(description__icontains=search) | Q(ref_no__icontains=search))

        txn_type = qp.get("txn_type")
        if txn_type:
            allowed = {c[0] for c in Transaction.TransactionType.choices}
            if txn_type not in allowed:
                raise ValidationError(
                    {"txn_type": f"Invalid value. Use one of: {', '.join(sorted(allowed))}."}
                )
            qs = qs.filter(txn_type=txn_type)

        purpose = qp.get("purpose")
        if purpose:
            allowed_purpose = {"personal", "split", "gift", "transfer"}
            if purpose not in allowed_purpose:
                raise ValidationError(
                    {"purpose": f"Invalid value. Use one of: {', '.join(sorted(allowed_purpose))}."}
                )
            qs = qs.filter(purpose=purpose)

        account_id = qp.get("account")
        if account_id:
            qs = qs.filter(account_id=account_id)

        subcategory_id = qp.get("subcategory")
        if subcategory_id:
            qs = qs.filter(items__subcategory_id=subcategory_id).distinct()

        person_id = qp.get("person")
        if person_id:
            qs = qs.filter(
                Q(items__person_id=person_id)
                | Q(items__shared_with=person_id)
                | Q(paid_by_id=person_id)
                | Q(participants__person_id=person_id)
            ).distinct()

        start_date = qp.get("start_date")
        if start_date:
            try:
                qs = qs.filter(txn_date__gte=date.fromisoformat(start_date))
            except ValueError:
                raise ValidationError({"start_date": "Invalid date. Use YYYY-MM-DD."})

        end_date = qp.get("end_date")
        if end_date:
            try:
                qs = qs.filter(txn_date__lte=date.fromisoformat(end_date))
            except ValueError:
                raise ValidationError({"end_date": "Invalid date. Use YYYY-MM-DD."})

        amount_min = qp.get("amount_min")
        if amount_min:
            try:
                qs = qs.filter(amount__gte=Decimal(amount_min))
            except (InvalidOperation, ValueError):
                raise ValidationError({"amount_min": "Invalid amount."})

        amount_max = qp.get("amount_max")
        if amount_max:
            try:
                qs = qs.filter(amount__lte=Decimal(amount_max))
            except (InvalidOperation, ValueError):
                raise ValidationError({"amount_max": "Invalid amount."})

        totals = {"credit": Decimal("0"), "debit": Decimal("0"), "transfer": Decimal("0")}
        for txn_type_val, amount in qs.values_list("txn_type", "amount"):
            if txn_type_val == Transaction.TransactionType.INCOME:
                totals["credit"] += amount
            elif txn_type_val == Transaction.TransactionType.EXPENSE:
                totals["debit"] += amount
            else:
                totals["transfer"] += amount

        page = self.paginate_queryset(qs)
        serializer = TransactionSerializer(
            page if page is not None else qs,
            many=True,
            context=self.get_serializer_context(),
        )
        body = {
            "category": CategorySerializer(category, context=self.get_serializer_context()).data,
            "summary": {
                "credit": str(totals["credit"]),
                "debit": str(totals["debit"]),
                "transfer": str(totals["transfer"]),
            },
        }
        if page is not None:
            body.update(self.get_paginated_response(serializer.data).data)
        else:
            body.update({"count": len(serializer.data), "results": serializer.data})
        return Response(body)


class SubCategoryViewSet(BaseModelViewSet):
    serializer_class = SubCategorySerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["name", "category__name"]
    ordering_fields = ["name", "created_at"]

    def get_queryset(self):
        qs = SubCategory.objects.filter(user=self.request.user).select_related("category")
        category_id = self.request.query_params.get("category")
        if category_id:
            qs = qs.filter(category_id=category_id)
        return qs.order_by(Lower("name"), "name")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
