import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  MoreHorizontal,
  Pencil,
  Receipt,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../api/client.js";
import { formatDay, formatMoney } from "../utils/format.js";
import { personRefId } from "../utils/peopleRefs.js";
import { equalShares, sumAttributedShareForPerson, transactionDisplayAmountForPerson } from "../utils/shareMath.js";

function lineItemLabel(it, index) {
  const name = it?.name?.trim();
  if (name) return name;
  const cat = it?.category_name || it?.category?.name;
  if (cat) return String(cat);
  return `Line ${index + 1}`;
}

/** Columns = participants (union across lines), rows = line items; cells = equal share or — */
function buildSplitTable(items, peopleById) {
  const list = Array.isArray(items) ? items : [];
  const participantIds = [];
  const seen = new Set();
  const idToName = new Map();

  for (const it of list) {
    for (const raw of Array.isArray(it.people) ? it.people : []) {
      const sid = personRefId(raw);
      if (!sid) continue;
      if (typeof raw === "object" && raw.name != null && String(raw.name).trim() !== "") {
        idToName.set(sid, String(raw.name));
      }
      if (!seen.has(sid)) {
        seen.add(sid);
        participantIds.push(sid);
      }
    }
  }

  const participants = participantIds.map((id) => ({
    id,
    name: idToName.get(id) ?? peopleById?.get(id)?.name ?? `#${id}`,
  }));

  const rows = list.map((it, index) => {
    const amount = Number(it.amount) || 0;
    const ids = (Array.isArray(it.people) ? it.people : [])
      .map((raw) => personRefId(raw))
      .filter(Boolean);
    const shares = equalShares(amount, ids.length);
    const shareById = new Map(ids.map((id_, i) => [id_, shares[i] ?? 0]));
    return {
      key: it.id ?? `idx-${index}`,
      label: lineItemLabel(it, index),
      amount,
      shareById,
    };
  });

  const participantTotals = participants.map((p) =>
    rows.reduce((s, r) => s + (r.shareById.get(p.id) ?? 0), 0)
  );

  const linesTotal = rows.reduce((s, r) => s + r.amount, 0);

  return { participants, rows, participantTotals, linesTotal };
}

function LineItemsSplitModal({
  open,
  onClose,
  txnDescription,
  items,
  peopleById,
}) {
  const { participants, rows, participantTotals, linesTotal: sumLines } = useMemo(
    () => buildSplitTable(items, peopleById),
    [items, peopleById]
  );

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const hasParticipants = participants.length > 0;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="line-split-modal-title"
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="min-w-0 flex items-center gap-2">
            <h2
              id="line-split-modal-title"
              className="truncate text-base font-semibold text-slate-900"
            >
             {txnDescription || "Split"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-4 py-3">
          {!hasParticipants && (
            <p className="mb-2 text-xs text-slate-500">
              No participants tagged on these lines - only line totals are shown. Edit the transaction
              to assign people per line.
            </p>
          )}
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full min-w-[320px] border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className="sticky left-0 z-[1] border-b border-r border-slate-200 bg-slate-100 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Item
                  </th>
                  {participants.map((p) => (
                    <th
                      key={p.id}
                      className="border-b border-slate-200 px-2 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      <span className="block max-w-[7rem] truncate sm:max-w-[10rem]" title={p.name}>
                        {p.name}
                      </span>
                    </th>
                  ))}
                  <th className="border-b border-slate-200 bg-slate-100 px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-700">
                     total
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className="border-b border-slate-100 last:border-b-0">
                    <td className="sticky left-0 z-[1] border-r border-slate-100 bg-white px-3 py-2 font-medium text-slate-800">
                      <span className="block max-w-[10rem] truncate sm:max-w-[14rem] capitalize" title={row.label}>
                        {row.label}
                      </span>
                    </td>
                    {hasParticipants &&
                      participants.map((p) => {
                        const v = row.shareById.get(p.id);
                        const has = v != null && v > 0;
                        return (
                          <td
                            key={p.id}
                            className="px-2 py-2 text-right tabular-nums text-slate-700"
                          >
                            {has ? formatMoney(v) : "—"}
                          </td>
                        );
                      })}
                    <td className="bg-slate-50/80 px-3 py-2 text-right font-semibold tabular-nums text-slate-900">
                      {formatMoney(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-semibold">
                  <td className="sticky left-0 z-[1] border-t border-r border-slate-200 bg-slate-100 px-3 py-2 text-left text-slate-800">
                    {hasParticipants ? "Net " : "Lines sum"}
                  </td>
                  {hasParticipants &&
                    participantTotals.map((total, i) => (
                      <td
                        key={participants[i].id}
                        className="border-t border-slate-200 px-2 py-2 text-right tabular-nums text-slate-900"
                      >
                        {formatMoney(total)}
                      </td>
                    ))}
                  <td className="border-t border-slate-200 bg-slate-200/60 px-3 py-2 text-right tabular-nums text-slate-900">
                    {formatMoney(sumLines)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TransactionItem({
  txn,
  account,
  paidBy,
  peopleById,
  amountContextPersonId,
  onEdit,
  onDelete,
  onSplit,
  onItems,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [splitModalOpen, setSplitModalOpen] = useState(false);

  const isExpense = txn.txn_type === "expense";
  const isTransfer = txn.txn_type === "transfer";
  const isIncome = txn.txn_type === "income";
  const accountLogo = resolveMediaUrl(account?.logo);
  const accountId = account?.id;

  const lineItems = Array.isArray(txn.items) ? txn.items : [];
  const hasLineItems = lineItems.length > 0;

  useEffect(() => {
    if (!splitModalOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSplitModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [splitModalOpen]);

  const displayAmount = useMemo(
    () => transactionDisplayAmountForPerson(txn, amountContextPersonId),
    [txn, amountContextPersonId]
  );
  const attributedLineShare = useMemo(
    () => (amountContextPersonId ? sumAttributedShareForPerson(txn, amountContextPersonId) : 0),
    [txn, amountContextPersonId]
  );
  const showLineShareLabel =
    Boolean(amountContextPersonId) && attributedLineShare > 0.005;

  return (
    <>
      <div
        className={`relative flex flex-col gap-0 border-b border-slate-100 px-4 py-4 last:border-0 ${
          menuOpen ? "z-40" : "z-0"
        }`}
      >
        <div className="flex items-start gap-3">
          {paidBy?.id ? (
            <Link
              to={`/people/${paidBy.id}/report`}
              title={`Open ${paidBy?.name || "person"} report`}
              className="mt-0.5 shrink-0"
            >
              {paidBy?.avatar ? (
                <img
                  src={resolveMediaUrl(paidBy.avatar)}
                  alt={paidBy?.name || "Payer"}
                  className="h-8 w-8 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                  {(paidBy?.name || "Y")[0]?.toUpperCase()}
                </span>
              )}
            </Link>
          ) : (
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
              SD
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!hasLineItems}
                aria-expanded={hasLineItems ? splitModalOpen : undefined}
                aria-haspopup="dialog"
                onClick={() => {
                  if (!hasLineItems) return;
                  setSplitModalOpen(true);
                }}
                className={`group flex min-w-0 flex-1 items-center gap-1 text-left ${
                  hasLineItems
                    ? "cursor-pointer rounded-md text-sm font-medium text-slate-800 hover:bg-slate-50 hover:text-brand-800"
                    : "cursor-default text-sm font-medium text-slate-800"
                }`}
              >
                <span className="truncate py-0.5">{txn.description || "—"}</span>
                {hasLineItems && (
                  <ChevronDown
                    className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-brand-600"
                    aria-hidden
                  />
                )}
              </button>
            </div>
            <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-400">
              <span className="font-medium text-slate-500">{formatDay(txn.txn_date)}</span>
              <span className="inline-flex items-center gap-1.5">
                {accountLogo &&
                  (accountId ? (
                    <Link to={`/accounts/${accountId}/report`} title="Open account report">
                      <img
                        src={accountLogo}
                        alt=""
                        className="h-4 w-8 shrink-0 rounded-sm border border-slate-200 bg-white object-contain"
                      />
                    </Link>
                  ) : (
                    <img
                      src={accountLogo}
                      alt=""
                      className="h-4 w-8 shrink-0 rounded-sm border border-slate-200 bg-white object-contain"
                    />
                  ))}
              </span>
              {txn.ref_no && <span>· {txn.ref_no}</span>}
            </div>
          </div>

        <div className="ml-auto flex shrink-0 items-start gap-2">
          <div className="flex flex-col items-end gap-0 pt-0.5">
            <p
              title={
                showLineShareLabel
                  ? "Amount attributed to this person from tagged line items (equal split per line)"
                  : undefined
              }
              className={`text-base font-bold tabular-nums ${
                isExpense ? "text-rose-600" : isTransfer ? "text-sky-600" : "text-emerald-600"
              }`}
            >
              {isExpense ? "-" : isIncome ? "+" : ""}
              {formatMoney(displayAmount)}
            </p>
            {showLineShareLabel && (
              <span className="text-[10px] font-medium leading-tight text-slate-400">
                Line share
              </span>
            )}
          </div>
          <div className="relative z-50">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="btn-ghost px-2 py-1.5"
                title="Actions"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full z-50 mt-1 w-40 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {txn.txn_type === "expense" && txn.purpose === "split" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSplit?.(txn);
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-brand-700 hover:bg-brand-50"
                    >
                      <Users className="h-4 w-4" />
                      Manage split
                    </button>
                  )}
                  {!(txn.txn_type === "expense" && txn.purpose === "split") && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onItems?.(txn);
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-brand-700 hover:bg-brand-50"
                    >
                      <Receipt className="h-4 w-4" />
                      {txn.txn_type === "transfer"
                        ? (txn.items?.length ?? 0) > 0
                          ? "Edit transfer person"
                          : "Set transfer person"
                        : (txn.items?.length ?? 0) > 0
                        ? "Manage items"
                        : "Add items"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit?.(txn);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete?.(txn);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <LineItemsSplitModal
        open={splitModalOpen && hasLineItems}
        onClose={() => setSplitModalOpen(false)}
        txnDescription={txn.description || ""}
        items={lineItems}
        peopleById={peopleById}
      />
    </>
  );
}
