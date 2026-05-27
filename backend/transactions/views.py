import csv
import io
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

from django.db import transaction as db_transaction
from django.db.models import Q
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from accounts.models import Account
from base_viewsets import BaseModelViewSet
from ledger.services import post_transaction

from .models import Split, SplitItem, Transaction, TransactionParticipant
from .serializers import TransactionItemSerializer, TransactionSerializer


class TransactionViewSet(BaseModelViewSet):
    serializer_class = TransactionSerializer
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = ["description", "ref_no"]
    ordering_fields = ["txn_date", "amount", "created_at", "id"]
    ordering = ["-txn_date", "-id"]

    def get_queryset(self):
        qs = (
            Transaction.objects.filter(user=self.request.user)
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
        )

        qp = self.request.query_params

        account_id = qp.get("account")
        if account_id:
            qs = qs.filter(account_id=account_id)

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

        # Items-based filters: category / subcategory / person
        category_id = qp.get("category")
        if category_id:
            qs = qs.filter(items__category_id=category_id).distinct()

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

        # Date filters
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

        # Amount filters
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

        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=["get", "put"], url_path="split")
    def split(self, request, pk=None):
        txn = self.get_object()

        if txn.txn_type != Transaction.TransactionType.EXPENSE or txn.purpose != "split":
            return Response(
                {"detail": "Split editing is available only for split-expense transactions."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if request.method.lower() == "get":
            try:
                split = txn.split
                splits = [
                    {
                        "id": item.id,
                        "person": item.person_id,
                        "amount": str(item.amount),
                    }
                    for item in split.items.all().order_by("id")
                ]
            except Split.DoesNotExist:
                splits = []

            return Response(
                {
                    "transaction": txn.id,
                    "amount": str(txn.amount),
                    "splits": splits,
                }
            )

        payload = request.data if isinstance(request.data, dict) else {}
        split_rows = payload.get("splits")
        if not isinstance(split_rows, list) or len(split_rows) == 0:
            return Response(
                {"splits": "Provide at least one split row."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        allowed_people_ids = set(request.user.persons.values_list("id", flat=True))
        normalized = []
        total = Decimal("0")
        for idx, row in enumerate(split_rows):
            if not isinstance(row, dict):
                return Response(
                    {"splits": f"Row {idx + 1} must be an object."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            person_id = row.get("person")
            if person_id not in (None, ""):
                try:
                    person_id = int(person_id)
                except (TypeError, ValueError):
                    return Response(
                        {"splits": f"Row {idx + 1}: invalid person."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if person_id not in allowed_people_ids:
                    return Response(
                        {"splits": f"Row {idx + 1}: invalid person."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            else:
                person_id = None

            try:
                amount = Decimal(str(row.get("amount")))
            except Exception:
                return Response(
                    {"splits": f"Row {idx + 1}: invalid amount."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if amount <= 0:
                return Response(
                    {"splits": f"Row {idx + 1}: amount must be > 0."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            normalized.append((person_id, amount))
            total += amount

        if total != txn.amount:
            return Response(
                {"splits": f"Splits total ({total}) must equal transaction amount ({txn.amount})."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with db_transaction.atomic():
            split, _ = Split.objects.get_or_create(transaction=txn)
            split.items.all().delete()
            SplitItem.objects.bulk_create(
                [
                    SplitItem(split=split, person_id=person_id, amount=amount)
                    for (person_id, amount) in normalized
                ]
            )

            participant_ids = {person_id for (person_id, _) in normalized if person_id is not None}
            if txn.paid_by_id:
                participant_ids.add(txn.paid_by_id)

            TransactionParticipant.objects.filter(transaction=txn).exclude(
                person_id__in=participant_ids
            ).delete()
            existing_ids = set(
                TransactionParticipant.objects.filter(transaction=txn).values_list(
                    "person_id", flat=True
                )
            )
            TransactionParticipant.objects.bulk_create(
                [
                    TransactionParticipant(transaction=txn, person_id=person_id)
                    for person_id in participant_ids
                    if person_id not in existing_ids
                ]
            )

        return Response({"detail": "Split saved."}, status=status.HTTP_200_OK)

    @action(detail=True, methods=["get", "put"], url_path="items")
    def items(self, request, pk=None):
        txn = self.get_object()

        if (
            txn.txn_type == Transaction.TransactionType.EXPENSE
            and txn.purpose == "split"
        ):
            return Response(
                {"detail": "Use the split endpoint for split-expense transactions."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if request.method.lower() == "get":
            item_rows = TransactionItemSerializer(
                txn.items.all().order_by("id"),
                many=True,
                context={"request": request},
            ).data
            return Response(
                {
                    "transaction": txn.id,
                    "amount": str(txn.amount),
                    "txn_type": txn.txn_type,
                    "purpose": txn.purpose,
                    "paid_by": txn.paid_by_id,
                    "participants": list(
                        txn.participants.values_list("person_id", flat=True)
                    ),
                    "items": item_rows,
                }
            )

        payload = request.data if isinstance(request.data, dict) else {}
        item_rows = payload.get("items")
        if not isinstance(item_rows, list):
            return Response(
                {"items": "Provide an items array."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        update_data = {"items": item_rows}
        participants = payload.get("participants")
        if participants is not None:
            update_data["participants"] = participants

        serializer = TransactionSerializer(
            txn,
            data=update_data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Items saved."}, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"], url_path="upload", parser_classes=[MultiPartParser])
    def upload(self, request):
        file = request.FILES.get("file")
        if not file:
            return Response({"detail": "No file provided."}, status=status.HTTP_400_BAD_REQUEST)

        account_id = request.data.get("account")
        if not account_id:
            return Response(
                {"detail": "account field is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            account = Account.objects.get(pk=account_id, user=request.user)
        except Account.DoesNotExist:
            return Response({"detail": "Invalid account."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            decoded = file.read().decode("utf-8-sig")
        except UnicodeDecodeError:
            return Response(
                {"detail": "File must be UTF-8 encoded CSV."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reader = csv.DictReader(io.StringIO(decoded))
        normalised_headers = {h.strip().lower(): h for h in (reader.fieldnames or [])}
        required = {"date", "description", "transaction_type", "amount"}
        missing = required - normalised_headers.keys()
        if missing:
            return Response(
                {"detail": f"Missing CSV columns: {', '.join(sorted(missing))}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        valid_types = {c[0] for c in Transaction.TransactionType.choices}
        errors = []
        created = []

        with db_transaction.atomic():
            for row_num, row in enumerate(reader, start=2):
                row_lower = {k.strip().lower(): (v or "").strip() for k, v in row.items()}

                txn_date_str = row_lower.get("date", "")
                description = row_lower.get("description", "")
                txn_type = row_lower.get("transaction_type", "").lower()
                amount_str = row_lower.get("amount", "")

                row_errors = []

                parsed_date = None
                try:
                    parsed_date = datetime.strptime(txn_date_str, "%m/%d/%Y").date()
                except ValueError:
                    row_errors.append("Invalid date (expected M/D/YYYY, e.g. 5/11/2026).")

                if txn_type not in valid_types:
                    row_errors.append(
                        f"Invalid transaction_type '{txn_type}'. Use: {', '.join(sorted(valid_types))}."
                    )

                parsed_amount = None
                try:
                    parsed_amount = Decimal(amount_str.replace(",", ""))
                    if parsed_amount <= 0:
                        row_errors.append("Amount must be greater than 0.")
                except (InvalidOperation, ValueError):
                    row_errors.append("Invalid amount.")

                if row_errors:
                    errors.append({"row": row_num, "errors": row_errors})
                    continue

                purpose = "transfer" if txn_type == "transfer" else "personal"
                txn = Transaction(
                    user=request.user,
                    account=account,
                    txn_type=txn_type,
                    txn_date=parsed_date,
                    description=description,
                    amount=parsed_amount,
                    purpose=purpose,
                )
                txn.hash = txn.generate_hash()
                if Transaction.objects.filter(hash=txn.hash).exists():
                    errors.append({"row": row_num, "errors": ["Duplicate — already exists, skipped."]})
                    continue
                txn.save()
                post_transaction(txn)
                created.append(txn.pk)

            if errors and not created:
                raise ValidationError({"detail": "All rows failed.", "errors": errors})

        return Response(
            {
                "created": len(created),
                "errors": errors,
            },
            status=status.HTTP_201_CREATED,
        )
