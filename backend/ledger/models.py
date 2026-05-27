from django.db import models


class LedgerEntry(models.Model):

    class EntryType(models.TextChoices):
        DEBIT = "debit"   # money goes out of account
        CREDIT = "credit" # money comes into account

    user = models.ForeignKey("users.User", on_delete=models.CASCADE)

    account = models.ForeignKey(
        "accounts.Account",
        on_delete=models.CASCADE,
        related_name="ledger_entries"
    )

    transaction = models.ForeignKey(
        "transactions.Transaction",
        on_delete=models.CASCADE,
        related_name="ledger_entries"
    )

    entry_type = models.CharField(max_length=10, choices=EntryType.choices)

    amount = models.DecimalField(max_digits=12, decimal_places=2)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]