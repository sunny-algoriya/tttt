# transactions/services/balance.py

from decimal import Decimal
from transactions.models import TransactionItem


def compute_person_balance(user, person):
    balance = Decimal("0.00")

    items = TransactionItem.objects.filter(
        transaction__user=user,
        person=person
    ).select_related("transaction")

    for item in items:
        txn = item.transaction
        payer = txn.paid_by if txn.paid_by else user

        if payer == user:
            # you paid, they consumed
            balance += item.amount

        elif item.person is None:
            # they paid, you consumed
            balance -= item.amount

    return balance