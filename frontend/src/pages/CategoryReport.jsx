import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Filter, X } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { listAccounts } from "../api/accounts.js";
import { getCategoryReport, listSubcategories } from "../api/categories.js";
import { listPeople } from "../api/people.js";
import CategoryPersonFilterFields from "../components/CategoryPersonFilterFields.jsx";
import Spinner from "../components/Spinner.jsx";
import TransactionList from "../components/TransactionList.jsx";
import { apiErrorMessage, formatMoney } from "../utils/format.js";

const PAGE_SIZE = 100;

export default function CategoryReport() {
  const { categoryId } = useParams();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [purpose, setPurpose] = useState("");
  const [account, setAccount] = useState("");
  const [person, setPerson] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState(null);
  const [summary, setSummary] = useState({ credit: "0.00", debit: "0.00", transfer: "0.00" });
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [people, setPeople] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [a, p, s] = await Promise.all([
          listAccounts({ page_size: 200 }),
          listPeople({ page_size: 200 }),
          listSubcategories({ page_size: 500 }),
        ]);
        setAccounts(a?.results ?? a ?? []);
        setPeople(p?.results ?? p ?? []);
        setSubcategories(s?.results ?? s ?? []);
      } catch (err) {
        toast.error(apiErrorMessage(err));
      }
    })();
  }, []);

  const baseParams = useMemo(
    () => ({
      page_size: PAGE_SIZE,
      ordering: "-txn_date",
      ...(search ? { search } : {}),
      ...(type ? { txn_type: type } : {}),
      ...(purpose ? { purpose } : {}),
      ...(account ? { account } : {}),
      ...(person ? { person } : {}),
      ...(subcategory ? { subcategory } : {}),
    }),
    [search, type, purpose, account, person, subcategory]
  );

  useEffect(() => {
    if (!categoryId) return;
    let cancelled = false;
    setLoading(true);
    getCategoryReport(categoryId, { ...baseParams, page: 1 })
      .then((data) => {
        if (cancelled) return;
        const results = data?.results ?? [];
        setItems(results);
        setCategory(data?.category ?? null);
        setSummary(data?.summary ?? { credit: "0.00", debit: "0.00", transfer: "0.00" });
        setCount(typeof data?.count === "number" ? data.count : results.length);
        setHasMore(Boolean(data?.next));
        setPage(1);
      })
      .catch((err) => !cancelled && toast.error(apiErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [categoryId, baseParams]);

  const loadMore = async () => {
    if (!categoryId || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const data = await getCategoryReport(categoryId, { ...baseParams, page: next });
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
  const activeFilterCount = [type, purpose, account, person, subcategory].filter(Boolean).length;
  const clearFilters = () => {
    setType("");
    setPurpose("");
    setAccount("");
    setPerson("");
    setSubcategory("");
  };

  return (
    <div className="space-y-6">
      <div>
        <Link to="/categories" className="inline-flex items-center gap-1 text-sm text-brand-700 hover:text-brand-800">
          <ArrowLeft className="h-4 w-4" /> Back to categories
        </Link>
        <h2 className="mt-1 text-xl font-bold text-slate-900">{category?.name || "Category"} report</h2>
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
          <div className="absolute inset-0 bg-slate-900/35" onClick={() => setFiltersOpen(false)} />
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
                  <button onClick={clearFilters} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800">
                    <X className="h-3.5 w-3.5" />
                    Clear all
                  </button>
                )}
                <button type="button" onClick={() => setFiltersOpen(false)} className="btn-ghost px-2 py-1" title="Close filters">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Type</option><option value="income">Income</option><option value="expense">Expense</option><option value="transfer">Transfer</option>
              </select>
              <select className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                <option value="">Purpose</option><option value="personal">Personal</option><option value="split">Split</option><option value="gift">Gift</option><option value="transfer">Money movement</option>
              </select>
              <select className="input" value={account} onChange={(e) => setAccount(e.target.value)}>
                <option value="">All accounts</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <CategoryPersonFilterFields
                categories={[]}
                subcategories={subcategories}
                people={people}
                category=""
                setCategory={() => {}}
                subcategory={subcategory}
                setSubcategory={setSubcategory}
                person={person}
                setPerson={setPerson}
                showCategory={false}
                showSubcategory
                showPerson
                fixedCategoryId={category?.id ?? ""}
              />
              <button type="button" className="btn-primary w-full" onClick={() => setFiltersOpen(false)}>Apply filters</button>
            </div>
          </aside>
        </div>
      )}
      <div className="card overflow-hidden p-0">
        {loading ? <div className="py-16"><Spinner /></div> : <>
          <TransactionList items={items} accountsById={accountsById} peopleById={peopleById} />
          {items.length > 0 && <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-500">
            <span>{count > items.length ? `${items.length} of ${count}` : `${count} results`}</span>
            {hasMore ? <button className="btn-secondary" onClick={loadMore} disabled={loadingMore}>{loadingMore ? "Loading..." : "Load more"}</button> : <span>End of list</span>}
          </div>}
        </>}
      </div>
    </div>
  );
}

function SummaryCard({ title, amount, tone }) {
  const tones = { emerald: "border-emerald-200 bg-emerald-50 text-emerald-700", rose: "border-rose-200 bg-rose-50 text-rose-700", sky: "border-sky-200 bg-sky-50 text-sky-700" };
  return <div className={`rounded-xl border px-4 py-3 ${tones[tone] || tones.sky}`}><p className="text-xs font-medium uppercase tracking-wide">{title}</p><p className="mt-1 text-lg font-bold tabular-nums">{formatMoney(amount || 0)}</p></div>;
}
