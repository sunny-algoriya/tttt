from django.db.models import Q, Sum
from .models import LedgerEntry

def post_transaction(transaction):

    account = transaction.account
    user = transaction.user

    # determine entry type based on account + txn type
    if account.account_type == "credit_card":
        if transaction.txn_type == "expense":
            entry_type = LedgerEntry.EntryType.CREDIT
        else:
            entry_type = LedgerEntry.EntryType.DEBIT
    else:
        if transaction.txn_type == "expense":
            entry_type = LedgerEntry.EntryType.DEBIT
        else:
            entry_type = LedgerEntry.EntryType.CREDIT

    # create ledger entry
    LedgerEntry.objects.create(
        user=user,
        account=account,
        transaction=transaction,
        entry_type=entry_type,
        amount=transaction.amount
    )
    



def get_account_balance(account):
    totals = account.ledger_entries.aggregate(
        credits=Sum("amount", filter=Q(entry_type="credit")),
        debits=Sum("amount", filter=Q(entry_type="debit")),
    )

    credits = totals["credits"] or 0
    debits = totals["debits"] or 0

    return credits - debits if account.account_type == "credit_card" else debits - credits

def rebuild_ledger_for_transaction(transaction):
    # delete old entries
    LedgerEntry.objects.filter(transaction=transaction).delete()

    # recreate
    post_transaction(transaction)