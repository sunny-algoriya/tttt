import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Filter, Plus, Upload, X } from "lucide-react";
import toast from "react-hot-toast";

import useFetch from "../hooks/useFetch.js";
import { listAccounts } from "../api/accounts.js";
import {
  listCategories,
  listSubcategories,
} from "../api/categories.js";
import { listPeople } from "../api/people.js";
import {
  deleteTransaction,
  getTransactionSplit,
  listTransactions,
  updateTransactionSplit,
  uploadTransactions,
} from "../api/transactions.js";
import CategoryPersonFilterFields from "../components/CategoryPersonFilterFields.jsx";
import Modal from "../components/Modal.jsx";
import Spinner from "../components/Spinner.jsx";
import TransactionForm from "../components/TransactionForm.jsx";
import TransactionItemsEditor from "../components/TransactionItemsEditor.jsx";
import TransactionList from "../components/TransactionList.jsx";
import { apiErrorMessage } from "../utils/format.js";

const PAGE_SIZE = 100;
const toIsoDate = (d) => d.toISOString().slice(0, 10);
const dateRangeFor = (preset) => {
  const now = new Date();
  const end = toIsoDate(now);
  if (preset === "this_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start_date: toIsoDate(start), end_date: end };
  }
  if (preset === "last_30_days") {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    return { start_date: toIsoDate(start), end_date: end };
  }
  if (preset === "last_90_days") {
    const start = new Date(now);
    start.setDate(start.getDate() - 90);
    return { start_date: toIsoDate(start), end_date: end };
  }
  return {};
};

export default function Transactions() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [purpose, setPurpose] = useState("");
  const [account, setAccount] = useState("");
  const [datePreset, setDatePreset] = useState("");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [dateDraftStart, setDateDraftStart] = useState("");
  const [dateDraftEnd, setDateDraftEnd] = useState("");
  const [amountMode, setAmountMode] = useState("");
  const [amountExact, setAmountExact] = useState("");
  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");
  const [amountModalOpen, setAmountModalOpen] = useState(false);
  const [amountDraftMode, setAmountDraftMode] = useState("exact");
  const [amountDraftExact, setAmountDraftExact] = useState("");
  const [amountDraftMin, setAmountDraftMin] = useState("");
  const [amountDraftMax, setAmountDraftMax] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [person, setPerson] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const fetchOptions = useCallback(async () => {
    const [a, c, s, p] = await Promise.all([
      listAccounts({ page_size: 200 }),
      listCategories({ page_size: 200 }),
      listSubcategories({ page_size: 500 }),
      listPeople({ page_size: 200 }),
    ]);
    return {
      accounts: a?.results ?? a ?? [],
      categories: c?.results ?? c ?? [],
      subcategories: s?.results ?? s ?? [],
      people: p?.results ?? p ?? [],
    };
  }, []);
  const { data: opts } = useFetch(fetchOptions, []);
  const accounts = opts?.accounts ?? [];
  const categories = opts?.categories ?? [];
  const subcategories = opts?.subcategories ?? [];
  const people = opts?.people ?? [];

  const accountsById = useMemo(() => {
    const m = new Map();
    accounts.forEach((a) => m.set(a.id, { id: a.id, name: a.name, logo: a.logo }));
    return m;
  }, [accounts]);
  const peopleById = useMemo(() => {
    const m = new Map();
    people.forEach((p) => m.set(p.id, { id: p.id, name: p.name, avatar: p.avatar }));
    return m;
  }, [people]);

  // Build the request params for the current filter state. Stable identity
  // (memoized on the primitive filters) so we can use it as an effect dep.
  const baseParams = useMemo(
    () => {
      const dateRange =
        datePreset === "custom"
          ? {
              ...(customStartDate ? { start_date: customStartDate } : {}),
              ...(customEndDate ? { end_date: customEndDate } : {}),
            }
          : dateRangeFor(datePreset);
      return {
      page_size: PAGE_SIZE,
      ordering: "-txn_date",
      ...(search ? { search } : {}),
      ...(type ? { txn_type: type } : {}),
      ...(purpose ? { purpose } : {}),
      ...(account ? { account } : {}),
      ...dateRange,
      ...(amountMode === "exact" && amountExact !== ""
        ? { amount_min: amountExact, amount_max: amountExact }
        : {}),
      ...(amountMode === "range" && amountMin !== "" ? { amount_min: amountMin } : {}),
      ...(amountMode === "range" && amountMax !== "" ? { amount_max: amountMax } : {}),
      ...(category ? { category } : {}),
      ...(subcategory ? { subcategory } : {}),
      ...(person ? { person } : {}),
      };
    },
    [
      search,
      type,
      purpose,
      account,
      datePreset,
      customStartDate,
      customEndDate,
      amountMode,
      amountExact,
      amountMin,
      amountMax,
      category,
      subcategory,
      person,
    ]
  );

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  // Bumped manually after CRUD to trigger a fresh page-1 fetch.
  const [reloadKey, setReloadKey] = useState(0);

  // Load page 1 whenever filters change or a manual refetch is requested.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listTransactions({ ...baseParams, page: 1 })
      .then((data) => {
        if (cancelled) return;
        const results = data?.results ?? data ?? [];
        setItems(results);
        setHasMore(Boolean(data?.next));
        setCount(
          typeof data?.count === "number" ? data.count : results.length
        );
        setPage(1);
      })
      .catch((err) => {
        if (cancelled) return;
        toast.error(apiErrorMessage(err));
        setItems([]);
        setHasMore(false);
        setCount(0);
        setPage(1);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [baseParams, reloadKey]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const data = await listTransactions({ ...baseParams, page: next });
      const more = data?.results ?? data ?? [];
      setItems((prev) => [...prev, ...more]);
      setHasMore(Boolean(data?.next));
      if (typeof data?.count === "number") setCount(data.count);
      setPage(next);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  };

  const refetch = () => setReloadKey((k) => k + 1);

  const activeFilterCount = [
    search,
    type,
    purpose,
    account,
    datePreset,
    datePreset === "custom" ? customStartDate : "",
    datePreset === "custom" ? customEndDate : "",
    amountMode,
    amountMode === "exact" ? amountExact : "",
    amountMode === "range" ? amountMin : "",
    amountMode === "range" ? amountMax : "",
    category,
    subcategory,
    person,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setType("");
    setPurpose("");
    setAccount("");
    setDatePreset("");
    setCustomStartDate("");
    setCustomEndDate("");
    setAmountMode("");
    setAmountExact("");
    setAmountMin("");
    setAmountMax("");
    setCategory("");
    setSubcategory("");
    setPerson("");
  };

  const openDateModal = () => {
    setDateDraftStart(customStartDate);
    setDateDraftEnd(customEndDate);
    setDateModalOpen(true);
  };
  const applyCustomDate = () => {
    setCustomStartDate(dateDraftStart);
    setCustomEndDate(dateDraftEnd);
    setDatePreset("custom");
    setDateModalOpen(false);
  };

  const openAmountModal = (mode) => {
    setAmountDraftMode(mode);
    setAmountDraftExact(amountExact);
    setAmountDraftMin(amountMin);
    setAmountDraftMax(amountMax);
    setAmountModalOpen(true);
  };
  const applyAmountFilter = () => {
    setAmountMode(amountDraftMode);
    if (amountDraftMode === "exact") {
      setAmountExact(amountDraftExact);
      setAmountMin("");
      setAmountMax("");
    } else {
      setAmountExact("");
      setAmountMin(amountDraftMin);
      setAmountMax(amountDraftMax);
    }
    setAmountModalOpen(false);
  };

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [splitOpen, setSplitOpen] = useState(false);
  const [splitTxn, setSplitTxn] = useState(null);
  const [splitRows, setSplitRows] = useState([]);
  const [splitIncludeMe, setSplitIncludeMe] = useState(false);
  const [splitSaving, setSplitSaving] = useState(false);
  const [splitLoading, setSplitLoading] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [itemsTxn, setItemsTxn] = useState(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadAccount, setUploadAccount] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleUpload = async () => {
    if (!uploadFile) return toast.error("Select a CSV file.");
    if (!uploadAccount) return toast.error("Select an account.");
    setUploading(true);
    try {
      const data = await uploadTransactions(uploadFile, uploadAccount);
      const msg = `${data.created} transaction${data.created !== 1 ? "s" : ""} imported.`;
      if (data.errors?.length) {
        toast.success(`${msg} ${data.errors.length} row(s) skipped.`);
      } else {
        toast.success(msg);
      }
      setUploadOpen(false);
      setUploadFile(null);
      setUploadAccount("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };
  const openEdit = (t) => {
    setEditing(t);
    setOpen(true);
  };
  const openItems = (t) => {
    setItemsTxn(t);
    setItemsOpen(true);
  };

  const openSplit = async (t) => {
    setSplitTxn(t);
    setSplitOpen(true);
    setSplitLoading(true);
    try {
      const data = await getTransactionSplit(t.id);
      const rows = (data?.splits ?? []).map((r) => ({
        person: r.person == null ? "__me__" : String(r.person),
        amount: String(r.amount ?? ""),
      }));
      setSplitIncludeMe(rows.some((r) => r.person === "__me__"));
      setSplitRows(rows.length > 0 ? rows : [{ person: "", amount: "" }]);
    } catch (err) {
      toast.error(apiErrorMessage(err));
      setSplitIncludeMe(false);
      setSplitRows([{ person: "", amount: "" }]);
    } finally {
      setSplitLoading(false);
    }
  };

  const setSplitRow = (idx, patch) =>
    setSplitRows((rows) => rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  const addSplitRow = () => setSplitRows((rows) => [...rows, { person: "", amount: "" }]);
  const removeSplitRow = (idx) =>
    setSplitRows((rows) => rows.filter((_, i) => i !== idx));
  const toggleIncludeMe = (checked) => {
    setSplitIncludeMe(checked);
    setSplitRows((rows) => {
      const withoutMe = rows.filter((r) => r.person !== "__me__");
      if (!checked) return withoutMe.length > 0 ? withoutMe : [{ person: "", amount: "" }];
      return [...withoutMe, { person: "__me__", amount: "" }];
    });
  };
  const autoSplitRows = () => {
    const selectedIndexes = splitRows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => !!row.person)
      .map(({ idx }) => idx);

    if (selectedIndexes.length === 0) {
      toast.error("Select at least one person to auto split.");
      return;
    }
    if (splitTarget <= 0) {
      toast.error("Transaction amount must be greater than 0.");
      return;
    }

    const n = selectedIndexes.length;
    const each = Math.floor((splitTarget / n) * 100) / 100;
    const last = +(splitTarget - each * (n - 1)).toFixed(2);

    setSplitRows((rows) =>
      rows.map((row, idx) => {
        const pos = selectedIndexes.indexOf(idx);
        if (pos === -1) return row;
        return {
          ...row,
          amount: pos === n - 1 ? last.toFixed(2) : each.toFixed(2),
        };
      })
    );
  };

  const splitTotal = useMemo(
    () => splitRows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0),
    [splitRows]
  );
  const splitTarget = Number(splitTxn?.amount || 0);
  const splitValid = Math.abs(splitTotal - splitTarget) < 0.005;

  const saveSplit = async () => {
    if (!splitTxn) return;
    if (splitRows.length === 0) return toast.error("Add at least one split row.");
    if (splitRows.some((r) => !r.person)) return toast.error("Pick a person for every split row.");
    if (splitRows.some((r) => (Number(r.amount) || 0) <= 0)) return toast.error("Amount must be > 0 for every split row.");
    if (!splitValid) return toast.error(`Split total (${splitTotal.toFixed(2)}) must equal transaction amount (${splitTarget.toFixed(2)}).`);

    setSplitSaving(true);
    try {
      await updateTransactionSplit(splitTxn.id, {
        splits: splitRows.map((r) => ({
          person: r.person === "__me__" ? null : Number(r.person),
          amount: String(Number(r.amount).toFixed(2)),
        })),
      });
      toast.success("Split saved");
      setSplitOpen(false);
      setSplitTxn(null);
      setSplitIncludeMe(false);
      setSplitRows([]);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSplitSaving(false);
    }
  };

  const remove = async (t) => {
    if (!confirm("Delete this transaction? This cannot be undone.")) return;
    try {
      await deleteTransaction(t.id);
      toast.success("Transaction deleted");
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Transactions</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setUploadOpen(true)}
            className="btn-icon-secondary"
            aria-label="Upload CSV"
            title="Upload CSV"
          >
            <Upload className="h-5 w-5" />
          </button>
          <button
            onClick={openCreate}
            className="btn-icon-primary"
            aria-label="New transaction"
            title="New transaction"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="relative z-20">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              className="input w-full"
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="btn-secondary inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Filter className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="badge bg-brand-100 text-brand-700">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-slate-900/35"
            onClick={() => setFiltersOpen(false)}
          />
          <aside className="absolute right-0 top-0 h-full w-full max-w-md overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h3 className="text-sm font-semibold text-slate-900">Filters</h3>
              <div className="flex items-center gap-2">
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reset all
                  </button>
                )}
                <button
                  onClick={() => setFiltersOpen(false)}
                  className="btn-ghost px-2 py-1"
                  title="Close filters"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3 p-4">
              <select
                className="input"
                value={datePreset}
                onChange={(e) => {
                  const next = e.target.value;
                  if (next === "custom") {
                    openDateModal();
                    return;
                  }
                  setDatePreset(next);
                  if (next !== "custom") {
                    setCustomStartDate("");
                    setCustomEndDate("");
                  }
                }}
              >
                <option value="">Date</option>
                <option value="this_month">This month</option>
                <option value="last_30_days">Last 30 days</option>
                <option value="last_90_days">Last 90 days</option>
                <option value="custom">Custom</option>
              </select>

              <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Payment Type</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
                <option value="transfer">Transfer</option>
              </select>

              <select
                className="input"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              >
                <option value="">Purpose</option>
                <option value="personal">Personal</option>
                <option value="split">Split</option>
                <option value="gift">Gift</option>
                <option value="transfer">Money movement</option>
              </select>

              <select
                className="input"
                value={account}
                onChange={(e) => setAccount(e.target.value)}
              >
                <option value="">Payment Method</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>

              <select
                className="input"
                value={amountMode}
                onChange={(e) => {
                  const next = e.target.value;
                  if (next === "exact" || next === "range") {
                    openAmountModal(next);
                  } else {
                    setAmountMode("");
                    setAmountExact("");
                    setAmountMin("");
                    setAmountMax("");
                  }
                }}
              >
                <option value="">Amount</option>
                <option value="exact">Exact amount</option>
                <option value="range">Amount range</option>
              </select>

              <CategoryPersonFilterFields
                categories={categories}
                subcategories={subcategories}
                people={people}
                category={category}
                setCategory={setCategory}
                subcategory={subcategory}
                setSubcategory={setSubcategory}
                person={person}
                setPerson={setPerson}
                showCategory
                showSubcategory={!!category}
                showPerson
              />

              <div className="pt-2">
                <button
                  type="button"
                  className="btn-primary w-full"
                  onClick={() => setFiltersOpen(false)}
                >
                  Apply filters
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      <div className="card relative overflow-visible p-0">
        {loading ? (
          <div className="py-16">
            <Spinner />
          </div>
        ) : (
          <>
            <TransactionList
              items={items}
              accountsById={accountsById}
              peopleById={peopleById}
              onEdit={openEdit}
              onDelete={remove}
              onSplit={openSplit}
              onItems={openItems}
            />
            {items.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3">
                <p className="text-xs text-slate-500 tabular-nums">
                  Showing <span className="font-semibold text-slate-700">{items.length}</span>
                  {count > items.length && (
                    <>
                      {" "}of{" "}
                      <span className="font-semibold text-slate-700">{count}</span>
                    </>
                  )}
                </p>
                {hasMore ? (
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="btn-secondary inline-flex items-center gap-2"
                  >
                    {loadingMore ? (
                      <>
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
                        Loading…
                      </>
                    ) : (
                      <>Load more</>
                    )}
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">End of list</span>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <Modal
        open={dateModalOpen}
        onClose={() => setDateModalOpen(false)}
        title="Custom Date Filter"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setDateModalOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={applyCustomDate}>
              Apply
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-500">Pick any start/end range.</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label">From</label>
              <input
                type="date"
                className="input"
                value={dateDraftStart}
                onChange={(e) => setDateDraftStart(e.target.value)}
                max={dateDraftEnd || undefined}
              />
            </div>
            <div>
              <label className="label">To</label>
              <input
                type="date"
                className="input"
                value={dateDraftEnd}
                onChange={(e) => setDateDraftEnd(e.target.value)}
                min={dateDraftStart || undefined}
                max={toIsoDate(new Date())}
              />
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={amountModalOpen}
        onClose={() => setAmountModalOpen(false)}
        title="Amount Filter"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setAmountModalOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={applyAmountFilter}>
              Apply
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setAmountDraftMode("exact")}
              className={`rounded-lg px-3 py-1.5 ${
                amountDraftMode === "exact"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Exact
            </button>
            <button
              type="button"
              onClick={() => setAmountDraftMode("range")}
              className={`rounded-lg px-3 py-1.5 ${
                amountDraftMode === "range"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Range
            </button>
          </div>
          {amountDraftMode === "exact" ? (
            <div>
              <label className="label">Exact amount</label>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className="input"
                placeholder="e.g. 1200"
                value={amountDraftExact}
                onChange={(e) => setAmountDraftExact(e.target.value)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Min amount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className="input"
                  value={amountDraftMin}
                  onChange={(e) => setAmountDraftMin(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Max amount</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className="input"
                  value={amountDraftMax}
                  onChange={(e) => setAmountDraftMax(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit transaction" : "New transaction"}
        size="lg"
      >
        <TransactionForm
          initial={editing}
          onCancel={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            refetch();
          }}
        />
      </Modal>

      <Modal
        open={splitOpen}
        onClose={() => {
          setSplitOpen(false);
          setSplitTxn(null);
          setSplitIncludeMe(false);
          setSplitRows([]);
        }}
        title={splitTxn ? `Split: ${splitTxn.description || "Transaction"}` : "Split"}
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => {
                setSplitOpen(false);
                setSplitTxn(null);
                setSplitIncludeMe(false);
                setSplitRows([]);
              }}
            >
              Cancel
            </button>
            <button className="btn-primary" onClick={saveSplit} disabled={splitSaving || splitLoading}>
              {splitSaving ? "Saving..." : "Save split"}
            </button>
          </>
        }
      >
        {splitLoading ? (
          <div className="py-6">
            <Spinner />
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Add who owes how much for this split expense.
            </p>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={splitIncludeMe}
                onChange={(e) => toggleIncludeMe(e.target.checked)}
              />
              Include me in split
            </label>
            {splitRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <div className="col-span-7">
                  <select
                    className="input"
                    value={row.person}
                    onChange={(e) => setSplitRow(idx, { person: e.target.value })}
                  >
                    <option value="">Select person</option>
                    <option value="__me__">You</option>
                    {people.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-4">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    inputMode="decimal"
                    className="input"
                    value={row.amount}
                    onChange={(e) => setSplitRow(idx, { amount: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="col-span-1">
                  <button
                    type="button"
                    className="btn-ghost w-full px-0 text-rose-600 hover:bg-rose-50"
                    onClick={() => removeSplitRow(idx)}
                    title="Remove"
                  >
                    x
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <button type="button" className="btn-secondary" onClick={addSplitRow}>
                + Add person
              </button>
              <button type="button" className="btn-secondary" onClick={autoSplitRows}>
                Auto split
              </button>
            </div>
            <div
              className={`rounded-lg border px-3 py-2 text-sm ${
                splitValid
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {splitTotal.toFixed(2)} / {splitTarget.toFixed(2)}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={itemsOpen}
        onClose={() => {
          setItemsOpen(false);
          setItemsTxn(null);
        }}
        title={
          itemsTxn
            ? itemsTxn.txn_type === "transfer"
              ? `Transfer: ${itemsTxn.description || "Transaction"}`
              : `Items: ${itemsTxn.description || "Transaction"}`
            : "Line items"
        }
        size="lg"
      >
        {itemsTxn && (
          <TransactionItemsEditor
            transaction={itemsTxn}
            onCancel={() => {
              setItemsOpen(false);
              setItemsTxn(null);
            }}
            onSaved={() => {
              setItemsOpen(false);
              setItemsTxn(null);
              refetch();
            }}
          />
        )}
      </Modal>

      <Modal
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false);
          setUploadFile(null);
          setUploadAccount("");
          if (fileInputRef.current) fileInputRef.current.value = "";
        }}
        title="Upload Transactions"
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => {
                setUploadOpen(false);
                setUploadFile(null);
                setUploadAccount("");
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
            >
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={handleUpload}
              disabled={uploading || !uploadFile || !uploadAccount}
            >
              {uploading ? "Uploading..." : "Upload"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            Upload a CSV file with columns:{" "}
            <span className="font-medium text-slate-700">date</span>,{" "}
            <span className="font-medium text-slate-700">Description</span>,{" "}
            <span className="font-medium text-slate-700">transaction_type</span>,{" "}
            <span className="font-medium text-slate-700">amount</span>.
          </p>
          <div>
            <label className="label">Account</label>
            <select
              className="input"
              value={uploadAccount}
              onChange={(e) => setUploadAccount(e.target.value)}
            >
              <option value="">Select account</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">CSV File</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
