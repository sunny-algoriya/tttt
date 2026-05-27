import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, RefreshCw, Users } from "lucide-react";

import useFetch from "../hooks/useFetch.js";
import { getDashboard } from "../api/dashboard.js";
import AccountCard from "../components/AccountCard.jsx";
import DashboardSummary from "../components/DashboardSummary.jsx";
import EmptyState from "../components/EmptyState.jsx";
import PersonCard from "../components/PersonCard.jsx";
import SpendOnPeopleCard from "../components/SpendOnPeopleCard.jsx";
import Spinner from "../components/Spinner.jsx";
import TopCategories from "../components/TopCategories.jsx";
import { MOCK_DASHBOARD } from "../data/mock.js";

export default function Dashboard() {
  const [accountScope, setAccountScope] = useState("all");
  const fetcher = useCallback(async () => {
    try {
      return await getDashboard({ account_scope: accountScope });
    } catch (e) {
      // graceful fallback to mock if backend isn't reachable
      if (!e.response) {
        return { ...MOCK_DASHBOARD, __mock: true };
      }
      throw e;
    }
  }, [accountScope]);
  const { data, loading, error, refetch } = useFetch(fetcher, [accountScope]);

  if (loading) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner label="Loading dashboard…" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Couldn't load dashboard"
        description="Check that the backend is running and you're signed in."
        action={
          <button onClick={refetch} className="btn-primary">
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dashboard</h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-medium">
            {[
              { id: "all", label: "All" },
              { id: "mine", label: "Mine" },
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
          <button onClick={refetch} className="btn-secondary" title="Refresh">
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      <DashboardSummary data={data} />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Accounts
          </h3>
          <Link
            to="/accounts"
            className="text-xs font-semibold text-brand-700 hover:text-brand-800"
          >
            Manage →
          </Link>
        </div>
        {(data.accounts || []).length === 0 ? (
          <div className="card">
            <EmptyState
              title="No accounts yet"
              description="Add a bank, wallet or credit card to start tracking balances."
              action={
                <Link to="/accounts" className="btn-primary">
                  <Plus className="h-4 w-4" /> Add account
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.accounts.map((a) => (
              <AccountCard key={a.id} account={a} />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <TopCategories items={data.top_categories || []} />
        <TopCategories
          items={data.top_subcategories || []}
          title="Top Subcategories"
          variant="subcategories"
          emptyText="No subcategory spend yet."
        />
        <SpendOnPeopleCard items={data.spend_on_people || []} />

        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-brand-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Per-Person Balances
              </h3>
            </div>
            <Link
              to="/people"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800"
            >
              All people →
            </Link>
          </div>
          {(data.person_balances || []).length === 0 ? (
            <p className="text-sm text-slate-500">No shared transactions yet.</p>
          ) : (
            <ul className="space-y-2">
              {data.person_balances.map((p, i) => (
                <li key={i}>
                  <PersonCard entry={p} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
