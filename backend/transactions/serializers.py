from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction as db_transaction
from rest_framework import serializers

from accounts.models import Account
from category.models import Category, SubCategory
from ledger.services import post_transaction, rebuild_ledger_for_transaction
from people.models import Person

from .models import Split, SplitItem, Transaction, TransactionItem, TransactionParticipant


class SplitItemSerializer(serializers.Serializer):
    id = serializers.IntegerField(required=False)
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), allow_null=True, required=False
    )
    subcategory = serializers.PrimaryKeyRelatedField(
        queryset=SubCategory.objects.all(), allow_null=True, required=False
    )
    person = serializers.PrimaryKeyRelatedField(
        queryset=Person.objects.all(), allow_null=True, required=False
    )

    def _request_user(self):
        request = self.context.get("request")
        return request.user if request is not None else None

    def validate_person(self, person):
        user = self._request_user()
        if person and user and person.user_id != user.id:
            raise serializers.ValidationError("Invalid person.")
        return person

    def validate_category(self, category):
        user = self._request_user()
        if category and user and category.user_id != user.id:
            raise serializers.ValidationError("Invalid category.")
        return category

    def validate_subcategory(self, subcategory):
        user = self._request_user()
        if subcategory and user and subcategory.user_id != user.id:
            raise serializers.ValidationError("Invalid subcategory.")
        return subcategory

    def validate(self, attrs):
        category = attrs.get("category")
        subcategory = attrs.get("subcategory")
        if category and subcategory and subcategory.category_id != category.id:
            raise serializers.ValidationError(
                {"subcategory": "Subcategory does not belong to the selected category."}
            )
        return attrs


class TransactionItemSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    category = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), allow_null=True, required=False
    )
    subcategory = serializers.PrimaryKeyRelatedField(
        queryset=SubCategory.objects.all(), allow_null=True, required=False
    )
    person = serializers.PrimaryKeyRelatedField(
        queryset=Person.objects.all(), allow_null=True, required=False
    )
    people = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        allow_empty=True,
        write_only=True,
        help_text="Person ids sharing this line item; must be subset of transaction participants.",
    )
    category_name = serializers.CharField(source="category.name", read_only=True)
    subcategory_name = serializers.CharField(source="subcategory.name", read_only=True)

    class Meta:
        model = TransactionItem
        fields = [
            "id",
            "category",
            "category_name",
            "subcategory",
            "subcategory_name",
            "person",
            "people",
            "name",
            "amount",
        ]

    def _request_user(self):
        request = self.context.get("request")
        return request.user if request is not None else None

    def validate_category(self, category):
        user = self._request_user()
        if category and user and category.user_id != user.id:
            raise serializers.ValidationError("Invalid category.")
        return category

    def validate_subcategory(self, subcategory):
        user = self._request_user()
        if subcategory and user and subcategory.user_id != user.id:
            raise serializers.ValidationError("Invalid subcategory.")
        return subcategory

    def validate_person(self, person):
        user = self._request_user()
        if person and user and person.user_id != user.id:
            raise serializers.ValidationError("Invalid person.")
        return person

    def validate_people(self, value):
        user = self._request_user()
        if not value:
            return []
        unique = list(dict.fromkeys(value))
        valid = Person.objects.filter(user=user, id__in=unique).count()
        if valid != len(unique):
            raise serializers.ValidationError("Invalid person id.")
        return unique

    def to_representation(self, instance):
        ret = super().to_representation(instance)
        # Clients need names without an extra people lookup; keep ids for symmetry.
        ret["people"] = [
            {"id": p.id, "name": p.name}
            for p in instance.shared_with.all().only("id", "name")
        ]
        return ret

    def validate(self, attrs):
        category = attrs.get("category")
        subcategory = attrs.get("subcategory")
        if category and subcategory and subcategory.category_id != category.id:
            raise serializers.ValidationError(
                {"subcategory": "Subcategory does not belong to the selected category."}
            )

        return attrs

        


class TransactionSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    account = serializers.PrimaryKeyRelatedField(queryset=Account.objects.all())
    paid_by = serializers.PrimaryKeyRelatedField(
        queryset=Person.objects.all(), allow_null=True, required=False
    )
    items = TransactionItemSerializer(many=True, required=False)
    splits = SplitItemSerializer(many=True, required=False)
    participants = serializers.PrimaryKeyRelatedField(
        queryset=Person.objects.all(), many=True, required=False, write_only=True
    )

    class Meta:
        model = Transaction
        fields = [
            "id",
            "user",
            "account",
            "paid_by",
            "purpose",
            "txn_type",
            "txn_date",
            "description",
            "amount",
            "ref_no",
            "hash",
            "created_at",
            "items",
            "splits",
            "participants",
        ]
        read_only_fields = ["id", "user", "hash", "created_at"]
        expandable_fields = ["category", "subcategory"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["participants"] = list(
            instance.participants.values_list("person_id", flat=True)
        )
        # Inline split items for convenience when present.
        if hasattr(instance, "split"):
            data["splits"] = [
                {
                    "id": si.id,
                    "person": si.person_id,
                    "amount": str(si.amount),
                    "category": None,
                    "subcategory": None,
                }
                for si in instance.split.items.all()
            ]
        return data

    def validate_account(self, account):
        request = self.context.get("request")
        if request is not None and account.user_id != request.user.id:
            raise serializers.ValidationError("Invalid account.")
        return account

    def validate_amount(self, amount):
        if amount is None or amount <= 0:
            raise serializers.ValidationError("Amount must be greater than 0.")
        return amount

    def validate_paid_by(self, person):
        request = self.context.get("request")
        if person is not None and request is not None and person.user_id != request.user.id:
            raise serializers.ValidationError("Invalid paid_by person.")
        return person

    def validate(self, attrs):
        items = attrs.get("items")
        splits = attrs.get("splits")
        amount = attrs.get("amount", getattr(self.instance, "amount", None))
        purpose = attrs.get("purpose", getattr(self.instance, "purpose", "personal"))
        txn_type = attrs.get("txn_type", getattr(self.instance, "txn_type", None))

        # Items are optional. When provided, their amounts must sum to the txn amount.
        if items is not None and len(items) > 0 and amount is not None:
            total = sum((Decimal(str(i["amount"])) for i in items), Decimal("0"))
            if total != Decimal(str(amount)):
                raise serializers.ValidationError(
                    {
                        "items": (
                            f"Items total ({total}) must equal transaction amount ({amount})."
                        )
                    }
                )

        # Splits are optional and managed via a separate endpoint; when provided
        # they must sum to the transaction amount.
        if splits is not None and len(splits) > 0 and amount is not None:
            total = sum((Decimal(str(s["amount"])) for s in splits), Decimal("0"))
            if total != Decimal(str(amount)):
                raise serializers.ValidationError(
                    {"splits": f"Splits total ({total}) must equal transaction amount ({amount})."}
                )

        if purpose in {"split", "gift"} and txn_type != Transaction.TransactionType.EXPENSE:
            raise serializers.ValidationError(
                {"purpose": "Split and gift purposes are allowed only for expense transactions."}
            )
        if purpose == "transfer" and txn_type != Transaction.TransactionType.TRANSFER:
            raise serializers.ValidationError(
                {"purpose": "Transfer purpose must be used with transfer transaction type."}
            )
        if txn_type == Transaction.TransactionType.TRANSFER and purpose != "transfer":
            raise serializers.ValidationError(
                {"purpose": "Transfer transactions must use transfer purpose."}
            )

        participant_objs = attrs.get("participants")
        allowed_participant_ids = None
        if participant_objs is not None:
            allowed_participant_ids = {p.id for p in participant_objs}
        elif getattr(self, "instance", None) is not None:
            allowed_participant_ids = set(
                self.instance.participants.values_list("person_id", flat=True)
            )

        if allowed_participant_ids is not None and items:
            for idx, item in enumerate(items):
                for pid in item.get("people") or []:
                    if pid not in allowed_participant_ids:
                        raise serializers.ValidationError(
                            {
                                "items": (
                                    f"Row {idx + 1}: shared people must be chosen from "
                                    "this transaction's participants."
                                )
                            }
                        )

        return attrs

    def _sync_participants(self, txn, participants=None):
        if participants is None:
            participant_ids = set(
                txn.items.filter(person__isnull=False).values_list("person_id", flat=True)
            )
            for item in txn.items.all().prefetch_related("shared_with"):
                participant_ids.update(item.shared_with.values_list("id", flat=True))
        else:
            participant_ids = {p.id for p in participants}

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
        to_create = [
            TransactionParticipant(transaction=txn, person_id=person_id)
            for person_id in participant_ids
            if person_id not in existing_ids
        ]
        if to_create:
            TransactionParticipant.objects.bulk_create(to_create)

    def create(self, validated_data):
        items_data = validated_data.pop("items", [])
        splits_data = validated_data.pop("splits", None)
        participants_data = validated_data.pop("participants", None)
        validated_data["user"] = self.context["request"].user

        with db_transaction.atomic():
            try:
                txn = Transaction.objects.create(**validated_data)
            except DjangoValidationError as exc:
                raise serializers.ValidationError(exc.message_dict if hasattr(exc, "message_dict") else exc.messages)

            # When splits are provided (via the dedicated endpoint), store the
            # explicit Split model alongside regular TransactionItems.
            if splits_data is not None:
                split = Split.objects.create(transaction=txn)
                for split_item in splits_data:
                    split_item.pop("id", None)

                    # Create SplitItem (SplitItem stores only person + amount)
                    split_obj = SplitItem(
                        split=split,
                        person=split_item.get("person"),
                        amount=split_item.get("amount"),
                    )
                    try:
                        split_obj.full_clean()
                    except DjangoValidationError as exc:
                        raise serializers.ValidationError(
                            {"splits": exc.message_dict if hasattr(exc, "message_dict") else exc.messages}
                        )
                    split_obj.save()

                    # Optionally mirror into TransactionItem when category data
                    # is provided; otherwise, leave items as separate concerns.
                    if items_data:
                        continue
            else:
                for item in items_data:
                    item.pop("id", None)
                    people_ids = item.pop("people", None)
                    obj = TransactionItem(transaction=txn, **item)
                    try:
                        obj.full_clean()
                    except DjangoValidationError as exc:
                        raise serializers.ValidationError(
                            {"items": exc.message_dict if hasattr(exc, "message_dict") else exc.messages}
                        )
                    obj.save()
                    if people_ids is not None:
                        obj.shared_with.set(people_ids)

            self._sync_participants(txn, participants_data)

            # Keep ledger in sync with newly created transactions.
            post_transaction(txn)

        return txn

    def update(self, instance, validated_data):
        items_data = validated_data.pop("items", None)
        splits_data = validated_data.pop("splits", None)
        participants_data = validated_data.pop("participants", None)

        with db_transaction.atomic():
            for attr, value in validated_data.items():
                setattr(instance, attr, value)
            try:
                instance.save()
            except DjangoValidationError as exc:
                raise serializers.ValidationError(
                    exc.message_dict if hasattr(exc, "message_dict") else exc.messages
                )

            # When provided, replace only the split set (simple, predictable behavior).
            if splits_data is not None:
                try:
                    split = instance.split
                except Split.DoesNotExist:
                    split = Split.objects.create(transaction=instance)

                split.items.all().delete()

                for split_item in splits_data:
                    split_item.pop("id", None)

                    split_obj = SplitItem(
                        split=split,
                        person=split_item.get("person"),
                        amount=split_item.get("amount"),
                    )
                    try:
                        split_obj.full_clean()
                    except DjangoValidationError as exc:
                        raise serializers.ValidationError(
                            {"splits": exc.message_dict if hasattr(exc, "message_dict") else exc.messages}
                        )
                    split_obj.save()

            elif items_data is not None:
                instance.items.all().delete()
                for item in items_data:
                    item.pop("id", None)
                    people_ids = item.pop("people", None)
                    obj = TransactionItem(transaction=instance, **item)
                    try:
                        obj.full_clean()
                    except DjangoValidationError as exc:
                        raise serializers.ValidationError(
                            {"items": exc.message_dict if hasattr(exc, "message_dict") else exc.messages}
                        )
                    obj.save()
                    if people_ids is not None:
                        obj.shared_with.set(people_ids)

            self._sync_participants(instance, participants_data)

            # Recompute ledger entry from current transaction state.
            rebuild_ledger_for_transaction(instance)

        return instance
