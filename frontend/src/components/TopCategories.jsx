import { Layers, Trophy } from "lucide-react";
import { formatMoney } from "../utils/format.js";
import CategoryIcon from "./CategoryIcon.jsx";

const COLORS = [
  "bg-brand-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-sky-500",
];

const HEADER_ICONS = { categories: Trophy, subcategories: Layers };

const labelOf = (item) =>
  item.subcategory__name ?? item.category__name ?? item.name ?? "—";

const subLabelOf = (item) =>
  item.subcategory__name ? item.category__name : null;

// Pick the right icon/color for the row, preferring the subcategory's own
// visuals and falling back to the parent category's.
const visualsOf = (item, variant) => {
  if (variant === "subcategories") {
    return {
      icon: item.subcategory__icon || item.category__icon,
      color: item.subcategory__color || item.category__color,
      isbackground:
        item.subcategory__isbackground ?? item.category__isbackground ?? true,
    };
  }
  return {
    icon: item.category__icon,
    color: item.category__color,
    isbackground: item.category__isbackground ?? true,
  };
};

export default function TopCategories({
  items = [],
  title = "Top Categories",
  variant = "categories",
  emptyText = "No category spend yet.",
}) {
  const max = items.reduce((m, c) => Math.max(m, Number(c.total ?? 0)), 0) || 1;
  const HeaderIcon = HEADER_ICONS[variant] ?? Trophy;
  const headerTone =
    variant === "subcategories" ? "text-sky-500" : "text-amber-500";

  return (
    <div className="card">
      <div className="mb-4 flex items-center gap-2">
        <HeaderIcon className={`h-4 w-4 ${headerTone}`} />
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((c, i) => {
            const total = Number(c.total ?? 0);
            const pct = (total / max) * 100;
            const sub = subLabelOf(c);
            const v = visualsOf(c, variant);
            return (
              <li key={i}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <div className="flex min-w-0 items-center gap-2">
                    <CategoryIcon
                      icon={v.icon}
                      color={v.color}
                      isbackground={v.isbackground}
                      size="xs"
                    />
                    <span className="min-w-0 truncate font-medium text-slate-700">
                      {labelOf(c)}
                      {sub && (
                        <span className="ml-1 text-xs font-normal text-slate-400">
                          · {sub}
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                    {formatMoney(total)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${COLORS[i % COLORS.length]}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
