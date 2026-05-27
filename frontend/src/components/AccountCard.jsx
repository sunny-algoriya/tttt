import { CreditCard, Landmark, Wallet } from "lucide-react";
import { resolveMediaUrl } from "../api/client.js";
import { accountTypeLabel, formatMoney } from "../utils/format.js";

const ICONS = { bank: Landmark, wallet: Wallet, credit_card: CreditCard };

export default function AccountCard({ account }) {
  const type = account.type ?? account.account_type;
  const Icon = ICONS[type] ?? Wallet;
  const isCredit = type === "credit_card";
  const balance = Number(account.balance ?? 0);
  const logoSrc = resolveMediaUrl(account.logo);

  return (
    <div className="card flex items-start gap-4">
      {logoSrc ? (
        <img
          src={logoSrc}
          alt=""
          width={100}
          height={50}
          className="h-[50px] w-[100px] shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
        />
      ) : (
        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
            isCredit
              ? "bg-rose-100 text-rose-600"
              : "bg-brand-100 text-brand-700"
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-slate-900">
            {account.name}
          </p>
          <span className="badge bg-slate-100 text-slate-600">
            {accountTypeLabel(type)}
          </span>
        </div>
        <p
          className={`mt-1 text-2xl font-bold tracking-tight ${
            isCredit ? "text-rose-600" : "text-slate-900"
          }`}
        >
          {formatMoney(balance)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {isCredit ? "Outstanding balance" : "Available balance"}
        </p>
      </div>
    </div>
  );
}
