import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Plus, Receipt } from "lucide-react";
import toast from "react-hot-toast";

import {
  listCategories,
  listSubcategories,
} from "../api/categories.js";
import { listPeople } from "../api/people.js";
import {
  getTransactionItems,
  updateTransaction,
  updateTransactionItems,
} from "../api/transactions.js";
import { apiErrorMessage } from "../utils/format.js";
import { normalizeItemPeopleIds } from "../utils/peopleRefs.js";
import Spinner from "./Spinner.jsx";
import {
  ItemRowEditor,
  PersonPickerField,
  emptyItem,
} from "./TransactionForm.jsx";

export default function TransactionItemsEditor({ transaction, onSaved, onCancel }) {
  const [people, setPeople] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [paidBy, setPaidBy] = useState("");
  const [transferPerson, setTransferPerson] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const txnType = transaction?.txn_type ?? "expense";
  const isRoundtripMode = txnType === "transfer";
  const txnAmount = Number(transaction?.amount || 0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [p, c, s, data] = await Promise.all([
          listPeople({ page_size: 200 }),
          listCategories({ page_size: 200 }),
          listSubcategories({ page_size: 500 }),
          getTransactionItems(transaction.id),
        ]);
        if (cancelled) return;
        setPeople(p?.results ?? p ?? []);
        setCategories(c?.results ?? c ?? []);
        setSubcategories(s?.results ?? s ?? []);
        setParticipants(
          (data?.participants ?? []).map((id) => String(id))
        );
        setPaidBy(data?.paid_by != null ? String(data.paid_by) : "");
        const rows = (data?.items ?? []).map((it) => ({
          ...emptyItem(),
          ...it,
          category: it.category ?? "",
          subcategory: it.subcategory ?? "",
          person: it.person ?? "",
          people: normalizeItemPeopleIds(it),
          amount: String(it.amount ?? ""),
        }));
        if (txnType === "transfer") {
          const first = rows[0];
          setTransferPerson(first?.person ? String(first.person) : "");
          setItems([]);
        } else {
          setItems(rows);
        }
      } catch (err) {
        if (!cancelled) toast.error(apiErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [transaction.id, txnType]);

  const peopleById = useMemo(() => {
    const m = new Map();
    for (const p of people) m.set(String(p.id), p);
    return m;
  }, [people]);

  /** Person record for the account holder (name "Sunny"). */
  const sunnyPerson = useMemo(
    () => people.find((p) => p.name.trim().toLowerCase() === "sunny"),
    [people]
  );
  const mePaid = paidBy === "";
  const friendPaid = !mePaid;
  const paidByPeople = useMemo(
    () =>
      sunnyPerson
        ? people.filter((p) => p.id !== sunnyPerson.id)
        : people,
    [people, sunnyPerson]
  );

  useEffect(() => {
    if (!isRoundtripMode || !friendPaid) return;
    if (sunnyPerson) {
      setTransferPerson(String(sunnyPerson.id));
    }
  }, [isRoundtripMode, friendPaid, sunnyPerson]);

  const setItem = (idx, patch) =>
    setItems((rows) => rows.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  const addItem = () => {
    const sharedCategory = items?.[0]?.category ?? "";
    const sharedSubcategory = items?.[0]?.subcategory ?? "";
    const sharedPeople = Array.isArray(items?.[0]?.people)
      ? [...items[0].people]
      : [];
    setItems((rows) => [
      ...rows,
      {
        ...emptyItem(),
        category: sharedCategory,
        subcategory: sharedSubcategory,
        people: sharedPeople,
        person: isRoundtripMode && paidBy ? paidBy : "",
      },
    ]);
  };

  const removeItem = (idx) =>
    setItems((rows) => rows.filter((_, i) => i !== idx));

  const itemsTotal = useMemo(
    () => items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0),
    [items]
  );
  const transferReady =
    isRoundtripMode &&
    transferPerson !== "" &&
    txnAmount > 0;
  const itemsValid =
    isRoundtripMode
      ? transferReady || items.length === 0
      : items.length === 0 || Math.abs(itemsTotal - txnAmount) < 0.005;

  const save = async () => {
    if (isRoundtripMode) {
      if (friendPaid && !sunnyPerson) {
        return toast.error('Add a person named "Sunny" in People to record money received from others.');
      }
      if (!transferPerson) {
        return toast.error(
          mePaid
            ? "Pick who received this transfer."
            : "Could not resolve Sunny for this transfer."
        );
      }
      if (txnAmount <= 0) {
        return toast.error("Transaction amount must be greater than 0.");
      }
    } else if (!itemsValid) {
      return toast.error(
        `Items total (${itemsTotal.toFixed(2)}) must equal transaction amount (${txnAmount.toFixed(2)}).`
      );
    }

    let payloadItems;
    if (isRoundtripMode) {
      const personName =
        peopleById.get(String(transferPerson))?.name ?? "";
      payloadItems = [
        {
          person: Number(transferPerson),
          name: personName,
          amount: String(txnAmount.toFixed(2)),
        },
      ];
    } else {
      payloadItems = items.map((it) => {
        const out = {
          name: it.name || "",
          amount: String(Number(it.amount).toFixed(2)),
        };
        if (it.category !== "") out.category = Number(it.category);
        if (it.subcategory !== "") out.subcategory = Number(it.subcategory);
        const shareIds = Array.from(
          new Set(
            (Array.isArray(it.people) ? it.people : [])
              .map((id) => Number(id))
              .filter((id) => Number.isFinite(id) && id > 0)
          )
        );
        if (shareIds.length > 0) out.people = shareIds;
        return out;
      });
    }

    const payload = { items: payloadItems };

    if (txnType === "expense") {
      const ids = Array.from(
        new Set(
          participants
            .map((id) => Number(id))
            .filter((id) => Number.isFinite(id) && id > 0)
        )
      );
      const itemPersonIds = items
        .map((it) => Number(it.person))
        .filter((id) => Number.isFinite(id) && id > 0);
      const itemShareIds = items.flatMap((it) =>
        (Array.isArray(it.people) ? it.people : [])
          .map((id) => Number(id))
          .filter((id) => Number.isFinite(id) && id > 0)
      );
      const merged = Array.from(
        new Set([...ids, ...itemPersonIds, ...itemShareIds])
      );
      if (merged.length > 0) payload.participants = merged;
    } else if (isRoundtripMode && transferPerson) {
      payload.participants = [Number(transferPerson)];
    }

    setSaving(true);
    try {
      if (isRoundtripMode) {
        const nextPaidBy = paidBy === "" ? null : Number(paidBy);
        const currentPaidBy = transaction?.paid_by ?? null;
        if (nextPaidBy !== currentPaidBy) {
          await updateTransaction(transaction.id, { paid_by: nextPaidBy });
        }
      }
      await updateTransactionItems(transaction.id, payload);
      toast.success(isRoundtripMode ? "Transfer details saved" : "Items saved");
      onSaved?.();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-6">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isRoundtripMode ? (
        <div className="space-y-4 rounded-xl border border-sky-200 bg-sky-50/50 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-sky-800">
            <ArrowLeftRight className="h-4 w-4 shrink-0" />
            Transfer to / from one person
          </div>

          <div>
            <label className="label">
              Paid by <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <PersonPickerField
              value={paidBy}
              onChange={setPaidBy}
              people={paidByPeople}
              setPeople={setPeople}
              placeholder="Pick who paid"
              allowEmpty
              emptyLabel="You (default)"
            />
            <p className="mt-1 text-xs text-slate-500">
              {friendPaid
                ? "Someone else paid — you (Sunny) are always the recipient on this transfer."
                : "You paid — pick who received the money below."}
            </p>
          </div>

          <div>
            <label className="label">Person</label>
            {friendPaid ? (
              sunnyPerson ? (
                <div className="input flex items-center gap-2 bg-slate-50 text-slate-800">
                  <span className="font-medium">{sunnyPerson.name}</span>
                  <span className="text-xs text-slate-500">(you — auto-filled)</span>
                </div>
              ) : (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Add a person named &quot;Sunny&quot; under People so transfers received from
                  others can be recorded.
                </p>
              )
            ) : (
              <PersonPickerField
                value={transferPerson}
                onChange={setTransferPerson}
                people={people}
                setPeople={setPeople}
                placeholder="Who received the money?"
              />
            )}
          </div>

          {transferPerson && txnAmount > 0 && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <p className="font-medium">
                {peopleById.get(String(transferPerson))?.name ?? "Person"}
              </p>
              <p className="mt-1 tabular-nums text-emerald-700">
                Amount: <span className="font-semibold">{txnAmount.toFixed(2)}</span>
                <span className="ml-1 text-xs font-normal text-emerald-600">
                  (full transfer, auto-filled)
                </span>
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
              <div className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-slate-900 shadow-sm">
                <Receipt className="h-3.5 w-3.5" />
                Line items
              </div>
            </div>
            <button type="button" onClick={addItem} className="btn-secondary">
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-slate-500">
            {transaction?.purpose === "gift"
              ? "Gift mode: line items are tracked without settlement."
              : "Optional breakdown. If you add rows, they must sum to the transaction amount."}
          </p>

          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
              No line items yet. Use + to add one.
            </p>
          ) : (
            <div className="space-y-3">
              {items.map((it, idx) => (
                <ItemRowEditor
                  key={idx}
                  it={it}
                  idx={idx}
                  isPersonMode={false}
                  peopleById={peopleById}
                  participantIds={participants}
                  txnType={txnType}
                  people={people}
                  setPeople={setPeople}
                  setItem={setItem}
                  removeItem={removeItem}
                  categories={categories}
                  subcategories={subcategories}
                  setCategories={setCategories}
                  setSubcategories={setSubcategories}
                />
              ))}
              <div
                className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm ${
                  itemsValid
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                <span className="font-semibold tabular-nums">
                  {itemsTotal.toFixed(2)} / {txnAmount.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={save}
          disabled={saving}
        >
          {saving ? "Saving…" : isRoundtripMode ? "Save transfer" : "Save items"}
        </button>
      </div>
    </div>
  );
}
