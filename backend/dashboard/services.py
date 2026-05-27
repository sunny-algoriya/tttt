from ledger.services import get_account_balance
from accounts.models import Account
from django.db.models import Case, DecimalField, F, Sum, Value, When
from decimal import Decimal
from transactions.models import SplitItem, Transaction, TransactionItem

def _filter_accounts_by_scope(accounts_qs, account_scope):
    if account_scope == "mine":
        return accounts_qs.filter(is_mine=True)
    if account_scope == "others":
        return accounts_qs.filter(is_mine=False)
    return accounts_qs


def _filter_transactions_by_scope(transactions_qs, account_scope):
    if account_scope == "mine":
        return transactions_qs.filter(account__is_mine=True)
    if account_scope == "others":
        return transactions_qs.filter(account__is_mine=False)
    return transactions_qs


def _get_credit_card_liability(account):
    # Credit-card balance is liability for THIS account only:
    # - paid_by is null: user paid via this card -> liability increases
    # - paid_by is set : someone paid/settled -> liability decreases
    total = (
        account.transactions.aggregate(
            liability=Sum(
                Case(
                    When(paid_by__isnull=True, then=F("amount")),
                    default=-F("amount"),
                    output_field=DecimalField(max_digits=12, decimal_places=2),
                )
            )
        )["liability"]
        or Decimal("0")
    )
    return total


def _get_dashboard_account_balance(account):
    if account.account_type == "credit_card":
        return _get_credit_card_liability(account)
    balance = get_account_balance(account)
    return -balance


def get_all_account_balances(user, account_scope="all"):
    accounts = []
    for account in _filter_accounts_by_scope(user.accounts.all(), account_scope):
        balance = _get_dashboard_account_balance(account)
        accounts.append({
            "id": account.id,
            "name": account.name,
            "type": account.account_type,
            "balance": balance,
            "logo": account.logo.url if account.logo else None,
        })
    return accounts

def get_net_worth(user, account_scope="all"):
    accounts = _filter_accounts_by_scope(Account.objects.filter(user=user), account_scope)

    assets = 0
    liabilities = 0

    for acc in accounts:
        bal = _get_dashboard_account_balance(acc)

        if acc.account_type == "credit_card":
            liabilities += bal
        else:
            assets += bal

    return {
        "assets": assets,
        "liabilities": liabilities,
        "net_worth": assets - liabilities
    }



def get_monthly_summary(user, account_scope="all"):
    from django.utils.timezone import now
    from datetime import date

    today = now().date()
    start = date(today.year, today.month, 1)

    qs = _filter_transactions_by_scope(
        Transaction.objects.filter(user=user, txn_date__gte=start),
        account_scope,
    )

    income = qs.filter(txn_type="income").aggregate(total=Sum("amount"))["total"] or 0
    expense = qs.filter(txn_type="expense").aggregate(total=Sum("amount"))["total"] or 0

    return {
        "income": income,
        "expense": expense,
        "savings": income - expense
    }

def get_top_categories(user, account_scope="all"):
    qs = TransactionItem.objects.filter(
        transaction__user=user,
        transaction__txn_type="expense",
        category__isnull=False,
    )
    if account_scope == "mine":
        qs = qs.filter(transaction__account__is_mine=True)
    elif account_scope == "others":
        qs = qs.filter(transaction__account__is_mine=False)

    return (
        qs.values(
            "category__name",
            "category__icon",
            "category__color",
            "category__isbackground",
        )
        .annotate(total=Sum("amount"))
        .order_by("-total")[:5]
    )

def get_top_subcategories(user, account_scope="all"):
    qs = TransactionItem.objects.filter(transaction__user=user, subcategory__isnull=False)
    if account_scope == "mine":
        qs = qs.filter(transaction__account__is_mine=True)
    elif account_scope == "others":
        qs = qs.filter(transaction__account__is_mine=False)

    return (
        qs.values(
            "subcategory__name",
            "subcategory__icon",
            "subcategory__color",
            "subcategory__isbackground",
            "category__name",
            "category__icon",
            "category__color",
            "category__isbackground",
        )
        .annotate(total=Sum("amount"))
        .order_by("-total")[:5]
    )

def get_person_balances(user, account_scope="all"):
    people = list(user.persons.all())
    balances = {
        person.id: {"person": person.name, "owed_to_me": Decimal("0"), "i_owe": Decimal("0")}
        for person in people
    }

    # Split-expense balances should come from SplitItem.
    split_items = SplitItem.objects.filter(
        split__transaction__user=user,
        split__transaction__purpose="split",
        split__transaction__txn_type="expense",
        **(
            {"split__transaction__account__is_mine": True}
            if account_scope == "mine"
            else {"split__transaction__account__is_mine": False}
            if account_scope == "others"
            else {}
        ),
    ).select_related("split__transaction")
    for item in split_items:
        txn = item.split.transaction
        payer = txn.paid_by_id
        consumer = item.person_id

        if payer is None:
            # User paid; selected person owes user.
            if consumer in balances:
                balances[consumer]["owed_to_me"] += item.amount
        else:
            # Friend paid; only "You" (null person) share means user owes payer.
            if consumer is None and payer in balances:
                balances[payer]["i_owe"] += item.amount

    # Transfer (roundtrip) still uses transaction items.
    transfer_items = TransactionItem.objects.filter(
        transaction__user=user,
        transaction__txn_type="transfer",
        **(
            {"transaction__account__is_mine": True}
            if account_scope == "mine"
            else {"transaction__account__is_mine": False}
            if account_scope == "others"
            else {}
        ),
    ).select_related("transaction")
    for item in transfer_items:
        payer = item.transaction.paid_by_id
        consumer = item.person_id
        if payer is None:
            if consumer in balances:
                balances[consumer]["owed_to_me"] += item.amount
        else:
            if payer in balances:
                balances[payer]["i_owe"] += item.amount

    person_balances = []
    for person in people:
        owed_to_me = balances[person.id]["owed_to_me"]
        i_owe = balances[person.id]["i_owe"]
        if owed_to_me == 0 and i_owe == 0:
            continue
        net = owed_to_me - i_owe
        person_balances.append(
            {
                "person_id": person.id,
                "person": person.name,
                "owed_to_me": float(owed_to_me),
                "i_owe": float(i_owe),
                "net": float(net),
            }
        )

    return person_balances


def get_person_balance(user, person_id, account_scope="all"):
    balances = get_person_balances(user, account_scope=account_scope)
    for row in balances:
        if row.get("person_id") == person_id:
            return row
    return {
        "person_id": person_id,
        "owed_to_me": 0.0,
        "i_owe": 0.0,
        "net": 0.0,
    }

def get_spend_on_people(user, account_scope="all"):
    # Total spend-on-people (person-wise, not category-wise)
    # for expenses where user paid directly.
    txns = (
        _filter_transactions_by_scope(Transaction.objects.filter(
            user=user,
            txn_type="expense",
            paid_by__isnull=True,
            purpose__in=["personal", "split"],
        ), account_scope)
        .select_related("account")
        .prefetch_related(
            "participants__person",
            "split__items__person",
            "items__shared_with",
        )
    )

    result = {}

    for txn in txns:
        txn_total = txn.amount or Decimal("0")
        if txn_total <= 0:
            continue
        direction = Decimal("1") if getattr(txn.account, "is_mine", False) else Decimal("-1")

        if txn.purpose == "split":
            # For split purpose, include only your own share as "-"
            # (rows where split person is null, or person name is "sunny").
            own_share_total = Decimal("0")
            if hasattr(txn, "split"):
                own_share_total = sum(
                    (
                        si.amount
                        for si in txn.split.items.all()
                        if si.person is None
                        or si.person.name.strip().lower() == "sunny"
                    ),
                    Decimal("0"),
                )
            if own_share_total <= 0:
                continue
            result["-"] = result.get("-", Decimal("0")) + (own_share_total * direction)
        else:
            # Personal-purpose (and gift in this branch): prefer line-item shares when set,
            # otherwise split the transaction total evenly among participants.
            participants = [p.person for p in txn.participants.all()]
            items_qs = list(txn.items.all())
            attributed = False
            if items_qs:
                for item in items_qs:
                    sharers = list(item.shared_with.all())
                    if not sharers:
                        continue
                    attributed = True
                    amt = item.amount or Decimal("0")
                    if amt <= 0:
                        continue
                    share = amt / Decimal(len(sharers))
                    for person in sharers:
                        result[person.name] = result.get(person.name, Decimal("0")) + (
                            share * direction
                        )
            if not attributed:
                if not participants:
                    continue
                count = Decimal(str(len(participants)))
                for person in participants:
                    result[person.name] = result.get(person.name, Decimal("0")) + (
                        (txn_total / count) * direction
                    )

    return [
        {"person": person, "amount": float(amount)}
        for person, amount in result.items()
    ]