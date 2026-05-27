import { ArrowDownLeft, ArrowUpRight, User } from "lucide-react";
import { formatMoney } from "../utils/format.js";

export default function PersonCard({ entry }) {
  const net = Number(entry.net ?? 0);
  const positive = net > 0;
  const zero = net === 0;

  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-3 min-w-0">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-500">
          <User className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {entry.person}
          </p>
          <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <ArrowDownLeft className="h-3 w-3 text-emerald-500" />
              {formatMoney(entry.owed_to_me)}
            </span>
            <span className="inline-flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3 text-rose-500" />
              {formatMoney(entry.i_owe)}
            </span>
          </div>
        </div>
      </div>
      <div
        className={`text-right text-sm font-semibold ${
          zero
            ? "text-slate-400"
            : positive
            ? "text-emerald-600"
            : "text-rose-600"
        }`}
      >
        <div>{positive ? "+" : ""}{formatMoney(net)}</div>
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {zero ? "Settled" : positive ? "Owes you" : "You owe"}
        </div>
      </div>
    </div>
  );
}
