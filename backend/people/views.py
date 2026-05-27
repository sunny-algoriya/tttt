from datetime import date
from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.db.models.functions import Lower
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from base_viewsets import BaseModelViewSet
from dashboard.services import get_person_balance
from transactions.models import Transaction
from transactions.serializers import TransactionSerializer
from transactions.services.line_item_share import display_amount_for_person_report

from .models import Person
from .serializers import PersonSerializer


class PersonViewSet(BaseModelViewSet):
    serializer_class = PersonSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["name"]
    ordering_fields = ["name", "id"]

    def get_queryset(self):
        return Person.objects.filter(user=self.request.user).order_by(Lower("name"), "name")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=["get"], url_path="report")
    def report(self, request, pk=None):
        person = self.get_object()
        qp = request.query_params
        account_scope = qp.get("account_scope", "all")
        if account_scope == "personal":
            account_scope = "mine"
        if account_scope not in {"all", "mine", "others"}:
            account_scope = "all"

        qs = (
            Transaction.objects.filter(user=request.user)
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
            .filter(
                Q(items__person_id=person.id)
                | Q(items__shared_with=person.id)
                | Q(paid_by_id=person.id)
                | Q(participants__person_id=person.id)
            )
            .distinct()
        )

        account_id = qp.get("account")
        if account_id:
            qs = qs.filter(account_id=account_id)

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

        category_id = qp.get("category")
        if category_id:
            qs = qs.filter(items__category_id=category_id).distinct()

        subcategory_id = qp.get("subcategory")
        if subcategory_id:
            qs = qs.filter(items__subcategory_id=subcategory_id).distinct()

        year = qp.get("year")
        if year:
            try:
                qs = qs.filter(txn_date__year=int(year))
            except (TypeError, ValueError):
                raise ValidationError({"year": "Invalid year."})

        month = qp.get("month")
        if month:
            try:
                month_int = int(month)
            except (TypeError, ValueError):
                raise ValidationError({"month": "Invalid month."})
            if month_int < 1 or month_int > 12:
                raise ValidationError({"month": "month must be between 1 and 12."})
            qs = qs.filter(txn_date__month=month_int)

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
        for txn in qs:
            contrib = display_amount_for_person_report(txn, person.id)
            if txn.txn_type == Transaction.TransactionType.INCOME:
                totals["credit"] += contrib
            elif txn.txn_type == Transaction.TransactionType.EXPENSE:
                totals["debit"] += contrib
            else:
                totals["transfer"] += contrib

        page = self.paginate_queryset(qs)
        serializer = TransactionSerializer(
            page if page is not None else qs,
            many=True,
            context=self.get_serializer_context(),
        )
        body = {
            "person": PersonSerializer(person, context=self.get_serializer_context()).data,
            "summary": {
                "credit": str(totals["credit"].quantize(Decimal("0.01"))),
                "debit": str(totals["debit"].quantize(Decimal("0.01"))),
                "transfer": str(totals["transfer"].quantize(Decimal("0.01"))),
            },
            "balance": get_person_balance(request.user, person.id, account_scope=account_scope),
        }
        if page is not None:
            paginated = self.get_paginated_response(serializer.data).data
            body.update(paginated)
        else:
            body.update({"count": len(serializer.data), "results": serializer.data})
        return Response(body)
