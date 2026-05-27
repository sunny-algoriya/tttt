import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ICON_OPTIONS, resolveIcon } from "../config/iconMap.js";
import { resolveColor } from "../config/styleMap.js";

/**
 * Grid icon picker. Bound to a single string `value` (the icon key).
 */
export default function IconPicker({ value, onChange, color = "slate" }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ICON_OPTIONS;
    return ICON_OPTIONS.filter(
      (o) => o.key.includes(q) || o.label.includes(q)
    );
  }, [query]);

  const selectedClass = resolveColor(color, { isbackground: true });

  return (
    <div>
      <div className="relative mb-2">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          className="input pl-8 py-1.5 text-sm"
          placeholder="Search icons…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="grid max-h-48 grid-cols-6 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-2 sm:grid-cols-8">
        {filtered.map(({ key, Icon }) => {
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              className={`grid aspect-square place-items-center rounded-lg border text-slate-600 transition ${
                selected
                  ? `${selectedClass} border-transparent ring-2 ring-brand-500`
                  : "border-slate-200 bg-white hover:bg-slate-100"
              }`}
              title={key}
              aria-pressed={selected}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="col-span-full py-4 text-center text-xs text-slate-400">
            No icons match "{query}"
          </p>
        )}
      </div>
      {value && (
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <span>Selected:</span>
          <span className="font-mono text-slate-700">{value}</span>
          {(() => {
            const Icon = resolveIcon(value);
            return <Icon className="h-3.5 w-3.5 text-slate-700" />;
          })()}
        </div>
      )}
    </div>
  );
}
