"""Person-specific amounts from tagged line shares (matches frontend shareMath.js)."""

from decimal import Decimal, ROUND_DOWN


def equal_shares_decimal(amount: Decimal, count: int) -> list[Decimal]:
    if count <= 0:
        return []
    amount = Decimal(amount)
    if amount <= 0:
        return []
    n = Decimal(count)
    each = (amount / n).quantize(Decimal("0.01"), rounding=ROUND_DOWN)
    last = (amount - each * (n - 1)).quantize(Decimal("0.01"))
    return [each] * (count - 1) + [last]


def attributed_share_from_shared_lines(txn, person_id: int) -> Decimal:
    """Sum equal-share slices on lines where `person_id` is in `shared_with`."""
    total = Decimal("0")
    for item in txn.items.all():
        ids = [p.id for p in item.shared_with.all()]
        if person_id not in ids:
            continue
        idx = ids.index(person_id)
        shares = equal_shares_decimal(item.amount or Decimal("0"), len(ids))
        if idx < len(shares):
            total += shares[idx]
    return total


def display_amount_for_person_report(txn, person_id: int) -> Decimal:
    """
    Amount to attribute to this person for summaries/lists:
    line-tag shares when present, otherwise full transaction amount.
    """
    share = attributed_share_from_shared_lines(txn, person_id)
    if share > Decimal("0.005"):
        return share
    return Decimal(txn.amount or 0)
