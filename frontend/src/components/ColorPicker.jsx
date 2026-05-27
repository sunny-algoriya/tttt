import { Check } from "lucide-react";
import { COLOR_OPTIONS, resolveSwatch } from "../config/styleMap.js";

/**
 * Swatch-based color picker. Bound to a single string `value` (the color key).
 */
export default function ColorPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {COLOR_OPTIONS.map((c) => {
        const selected = value === c;
        return (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            aria-pressed={selected}
            className={`relative grid h-8 w-8 place-items-center rounded-full ${resolveSwatch(c)} transition hover:scale-110 ${
              selected ? "ring-2 ring-offset-2 ring-slate-700" : ""
            }`}
            title={c}
          >
            {selected && <Check className="h-4 w-4 text-white" />}
          </button>
        );
      })}
    </div>
  );
}
