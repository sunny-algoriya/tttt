import { personRefId } from "./peopleRefs.js";

/** Equal split with last sharer absorbing rounding remainder (sums to line amount). */
export function equalShares(amount, count) {
  const total = Number(amount) || 0;
  const n = Math.max(0, Math.floor(count));
  if (n <= 0 || total <= 0) return [];
  const each = Math.floor((total / n) * 100) / 100;
  const last = +(total - each * (n - 1)).toFixed(2);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? last : each));
}

/** Sum this person's equal-share slices across lines where they appear in `people`. */
export function sumAttributedShareForPerson(txn, personId) {
  if (personId == null || personId === "") return 0;
  const pid = String(personId);
  const items = Array.isArray(txn.items) ? txn.items : [];
  let total = 0;
  for (const it of items) {
    const ids = (Array.isArray(it.people) ? it.people : [])
      .map((raw) => personRefId(raw))
      .filter(Boolean);
    const idx = ids.indexOf(pid);
    if (idx === -1) continue;
    const amount = Number(it.amount) || 0;
    const shares = equalShares(amount, ids.length);
    total += shares[idx] ?? 0;
  }
  return total;
}

/**
 * When viewing a person-scoped list, show their attributed line-share when tagged;
 * otherwise fall back to full transaction amount (participant / payer match, etc.).
 */
export function transactionDisplayAmountForPerson(txn, contextPersonId) {
  if (!contextPersonId) return Number(txn.amount) || 0;
  const share = sumAttributedShareForPerson(txn, contextPersonId);
  if (share > 0.005) return share;
  return Number(txn.amount) || 0;
}
