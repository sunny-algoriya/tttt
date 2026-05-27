import { useMemo } from "react";
import EmptyState from "./EmptyState.jsx";
import TransactionItem from "./TransactionItem.jsx";
import { formatMoney, formatMonthYear, monthKey } from "../utils/format.js";
import { transactionDisplayAmountForPerson } from "../utils/shareMath.js";

export default function TransactionList({
  items = [],
  accountsById,
  peopleById,
  amountContextPersonId,
  onEdit,
  onDelete,
  onSplit,
  onItems,
}) {
  // Preserve the upstream order (which is "newest first") and bucket into
  // (year, month) groups. We use a Map so insertion order is stable.
  const groups = useMemo(() => {
    const map = new Map();
    for (const t of items) {
      const key = monthKey(t.txn_date);
      if (!map.has(key)) {
        map.set(key, {
          key,
          ...formatMonthYear(t.txn_date),
          items: [],
          expenseTotal: 0,
        });
      }
      const g = map.get(key);
      g.items.push(t);
      if (t.txn_type === "expense") {
        g.expenseTotal += transactionDisplayAmountForPerson(t, amountContextPersonId);
      }
    }
    return Array.from(map.values());
  }, [items, amountContextPersonId]);

  if (items.length === 0) {
    return (
      <EmptyState
        title="No transactions yet"
        description="Create your first transaction to start building your ledger."
      />
    );
  }

  return (
    <div>
      {groups.map((g) => (
        <section key={g.key}>
          <header className="flex items-baseline justify-between gap-3 border-y border-slate-200 bg-slate-50/70 px-4 py-2.5">
            <div className="leading-tight">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {g.year}
              </p>
              <p className="text-base font-bold text-slate-900">{g.month}</p>
            </div>
            <div className="text-right leading-tight">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {g.items.length} txn{g.items.length === 1 ? "" : "s"}
              </p>
              <p
                className={`text-sm font-semibold tabular-nums ${
                  g.expenseTotal > 0 ? "text-dark-600" : "text-slate-400"
                }`}
              >
                {g.expenseTotal > 0 ? `${formatMoney(g.expenseTotal)}` : "—"}
              </p>
            </div>
          </header>
          <div className="divide-y divide-slate-100">
            {g.items.map((t) => (
              <TransactionItem
                key={t.id}
                txn={t}
                account={accountsById?.get(t.account)}
                paidBy={t.paid_by ? peopleById?.get(t.paid_by) : null}
                peopleById={peopleById}
                amountContextPersonId={amountContextPersonId}
                onEdit={onEdit}
                onDelete={onDelete}
                onSplit={onSplit}
                onItems={onItems}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
