import { UserRound } from "lucide-react";
import { formatMoney } from "../utils/format.js";

export default function SpendOnPeopleCard({ items = [] }) {
  return (
    <div className="card">
      <div className="mb-4 flex items-center gap-2">
        <UserRound className="h-4 w-4 text-violet-500" />
        <h3 className="text-sm font-semibold text-slate-900">Spend On People</h3>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No people spend data yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((row, idx) => (
            <li
              key={`${row.person}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-800">
                  {row.person || "Unknown"}
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                {formatMoney(row.amount ?? 0)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
