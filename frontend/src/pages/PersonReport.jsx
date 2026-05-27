import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Filter, Search, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { listAccounts } from "../api/accounts.js";
import { listCategories, listSubcategories } from "../api/categories.js";
import { getPersonReport } from "../api/people.js";
import CategoryPersonFilterFields from "../components/CategoryPersonFilterFields.jsx";
import Spinner from "../components/Spinner.jsx";
import TransactionList from "../components/TransactionList.jsx";
import { apiErrorMessage, formatMoney } from "../utils/format.js";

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
export default function PersonReport() {
  const { personId } = useParams();
  const [accountScope, setAccountScope] = useState("all");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [purpose, setPurpose] = useState("");
  const [account, setAccount] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [datePreset, setDatePreset] = useState("");
  const [amountMin, setAmountMin] = useState("");
  const [amountMax, setAmountMax] = useState("");

  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [items, setItems] = useState([]);
  const [person, setPerson] = useState(null);
  const [summary, setSummary] = useState({ credit: "0.00", debit: "0.00", transfer: "0.00" });
  const [balance, setBalance] = useState({ owed_to_me: 0, i_owe: 0, net: 0 });
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [a, c, s] = await Promise.all([
          listAccounts({ page_size: 200 }),
          listCategories({ page_size: 200 }),
          listSubcategories({ page_size: 500 }),
        ]);
        setAccounts(a?.results ?? a ?? []);
        setCategories(c?.results ?? c ?? []);
        setSubcategories(s?.results ?? s ?? []);
      } catch (err) {
        toast.error(apiErrorMessage(err));
      }
    })();
  }, []);

  const baseParams = useMemo(() => {
    const dateRange = dateRangeFor(datePreset);
    return {
      page_size: PAGE_SIZE,
      ordering: "-txn_date",
      ...(search ? { search } : {}),
      ...(type ? { txn_type: type } : {}),
      ...(purpose ? { purpose } : {}),
      ...(account ? { account } : {}),
      ...(category ? { category } : {}),
      ...(subcategory ? { subcategory } : {}),
      ...(amountMin ? { amount_min: amountMin } : {}),
      ...(amountMax ? { amount_max: amountMax } : {}),
      ...(accountScope ? { account_scope: accountScope } : {}),
      ...dateRange,
    };
  }, [search, type, purpose, account, category, subcategory, amountMin, amountMax, datePreset, accountScope]);

  useEffect(() => {
    if (!personId) return;
    let cancelled = false;
    setLoading(true);
    getPersonReport(personId, { ...baseParams, page: 1 })
      .then((data) => {
        if (cancelled) return;
        const results = data?.results ?? [];
        setItems(results);
        setPerson(data?.person ?? null);
        setSummary(data?.summary ?? { credit: "0.00", debit: "0.00", transfer: "0.00" });
        setBalance(data?.balance ?? { owed_to_me: 0, i_owe: 0, net: 0 });
        setCount(typeof data?.count === "number" ? data.count : results.length);
        setHasMore(Boolean(data?.next));
        setPage(1);
      })
      .catch((err) => {
        if (!cancelled) toast.error(apiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [personId, baseParams, reloadKey]);

  const loadMore = async () => {
    if (!personId || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const data = await getPersonReport(personId, { ...baseParams, page: next });
      const more = data?.results ?? [];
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

  const refetch = useCallback(() => setReloadKey((k) => k + 1), []);
  const accountsById = useMemo(() => {
    const m = new Map();
    accounts.forEach((a) => m.set(a.id, { id: a.id, name: a.name, logo: a.logo }));
    return m;
  }, [accounts]);

  /** Resolve payer avatar links + line-split modal names for the report subject. */
  const peopleById = useMemo(() => {
    const m = new Map();
    if (person?.id != null) m.set(String(person.id), person);
    return m;
  }, [person]);

  const activeFilterCount = [
    search,
    type,
    purpose,
    account,
    category,
    subcategory,
    amountMin,
    amountMax,
    datePreset,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setType("");
    setPurpose("");
    setAccount("");
    setCategory("");
    setSubcategory("");
    setAmountMin("");
    setAmountMax("");
    setDatePreset("");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link to="/people" className="inline-flex items-center gap-1 text-sm text-brand-700 hover:text-brand-800">
            <ArrowLeft className="h-4 w-4" />
            Back to people
          </Link>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            {person?.name ? `${person.name} report` : "Person report"}
          </h2>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-medium">
          {[
            { id: "all", label: "All" },
            { id: "personal", label: "Personal" },
            { id: "others", label: "Others" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAccountScope(opt.id)}
              className={`rounded-lg px-3 py-1.5 ${
                accountScope === opt.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
        <div className="min-w-[180px] sm:min-w-0">
          <SummaryCard title="Credit" amount={summary.credit} tone="emerald" />
        </div>
        <div className="min-w-[180px] sm:min-w-0">
          <SummaryCard title="Debit" amount={summary.debit} tone="rose" />
        </div>
        <div className="min-w-[180px] sm:min-w-0">
          <SummaryCard title="Transfer" amount={summary.transfer} tone="sky" />
        </div>
      </div>
      <div className="card py-3">
        {Number(balance?.net || 0) > 0 ? (
          <p className="text-sm text-emerald-700">
            <span className="font-semibold">{person?.name || "This person"}</span> owes you{" "}
            <span className="font-semibold tabular-nums">{formatMoney(balance.net)}</span>.
          </p>
        ) : Number(balance?.net || 0) < 0 ? (
          <p className="text-sm text-rose-700">
            You owe <span className="font-semibold">{person?.name || "this person"}</span>{" "}
            <span className="font-semibold tabular-nums">{formatMoney(Math.abs(Number(balance.net)))}</span>.
          </p>
        ) : (
          <p className="text-sm text-slate-600">No pending balance with {person?.name || "this person"}.</p>
        )}
      </div>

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
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Filter className="h-4 w-4 text-slate-500" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="badge bg-brand-100 text-brand-700">{activeFilterCount} active</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {activeFilterCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="btn-ghost px-2 py-1"
                  title="Close filters"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <select className="input" value={datePreset} onChange={(e) => setDatePreset(e.target.value)}>
                <option value="">Date</option>
                <option value="this_month">This month</option>
                <option value="last_30_days">Last 30 days</option>
                <option value="last_90_days">Last 90 days</option>
              </select>
              <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Type</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
                <option value="transfer">Transfer</option>
              </select>
              <select className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                <option value="">Purpose</option>
                <option value="personal">Personal</option>
                <option value="split">Split</option>
                <option value="gift">Gift</option>
                <option value="transfer">Money movement</option>
              </select>
              <select className="input" value={account} onChange={(e) => setAccount(e.target.value)}>
                <option value="">Payment method</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <CategoryPersonFilterFields
                categories={categories}
                subcategories={subcategories}
                people={[]}
                category={category}
                setCategory={setCategory}
                subcategory={subcategory}
                setSubcategory={setSubcategory}
                person=""
                setPerson={() => {}}
                showCategory
                showSubcategory={!!category}
                showPerson={false}
              />
              <input
                className="input"
                type="number"
                step="0.01"
                inputMode="decimal"
                value={amountMin}
                placeholder="Amount min"
                onChange={(e) => setAmountMin(e.target.value)}
              />
              <input
                className="input"
                type="number"
                step="0.01"
                inputMode="decimal"
                value={amountMax}
                placeholder="Amount max"
                onChange={(e) => setAmountMax(e.target.value)}
              />
              <button
                type="button"
                className="btn-primary w-full"
                onClick={() => setFiltersOpen(false)}
              >
                Apply filters
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="card overflow-hidden p-0">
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
              amountContextPersonId={personId}
            />
            {items.length > 0 && (
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-500">
                <span className="tabular-nums">
                  {count > items.length ? `${items.length} of ${count}` : `${count} results`}
                </span>
                {hasMore ? (
                  <button className="btn-secondary" onClick={loadMore} disabled={loadingMore}>
                    {loadingMore ? "Loading..." : "Load more"}
                  </button>
                ) : (
                  <span>End of list</span>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ title, amount, tone }) {
  const tones = {
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    rose: "border-rose-200 bg-rose-50 text-rose-700",
    sky: "border-sky-200 bg-sky-50 text-sky-700",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 ${tones[tone] || tones.sky}`}>
      <p className="text-xs font-medium uppercase tracking-wide">{title}</p>
      <p className="mt-1 text-lg font-bold tabular-nums">{formatMoney(amount || 0)}</p>
    </div>
  );
}
