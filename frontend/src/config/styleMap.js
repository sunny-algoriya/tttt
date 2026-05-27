/**
 * Semantic backend color tokens → Tailwind class strings.
 *
 * IMPORTANT: every value in these maps must be a STATIC string literal so
 * Tailwind's content scanner can pick the classes up at build time. Never
 * concatenate API strings into class names — that bypasses the safelist and
 * the classes will be purged from production CSS.
 */

/** With background chip + matching text color. Used when isbackground=true. */
export const COLOR_MAP = {
  slate: "bg-slate-100 text-slate-600",
  gray: "bg-gray-100 text-gray-600",
  red: "bg-red-100 text-red-600",
  orange: "bg-orange-100 text-orange-600",
  amber: "bg-amber-100 text-amber-700",
  yellow: "bg-yellow-100 text-yellow-700",
  lime: "bg-lime-100 text-lime-700",
  green: "bg-green-100 text-green-600",
  emerald: "bg-emerald-100 text-emerald-600",
  teal: "bg-teal-100 text-teal-600",
  cyan: "bg-cyan-100 text-cyan-600",
  sky: "bg-sky-100 text-sky-600",
  blue: "bg-blue-100 text-blue-600",
  indigo: "bg-indigo-100 text-indigo-600",
  violet: "bg-violet-100 text-violet-600",
  purple: "bg-purple-100 text-purple-600",
  fuchsia: "bg-fuchsia-100 text-fuchsia-600",
  pink: "bg-pink-100 text-pink-600",
  rose: "bg-rose-100 text-rose-600",
  brand: "bg-brand-100 text-brand-700",
  default: "bg-slate-100 text-slate-600",
};

/** Solid (no background). Used when isbackground=false. */
export const SOLID_COLOR_MAP = {
  slate: "text-slate-600",
  gray: "text-gray-600",
  red: "text-red-600",
  orange: "text-orange-600",
  amber: "text-amber-600",
  yellow: "text-yellow-600",
  lime: "text-lime-600",
  green: "text-green-600",
  emerald: "text-emerald-600",
  teal: "text-teal-600",
  cyan: "text-cyan-600",
  sky: "text-sky-600",
  blue: "text-blue-600",
  indigo: "text-indigo-600",
  violet: "text-violet-600",
  purple: "text-purple-600",
  fuchsia: "text-fuchsia-600",
  pink: "text-pink-600",
  rose: "text-rose-600",
  brand: "text-brand-600",
  default: "text-slate-600",
};

/** Solid swatch for color-pickers and dot indicators. */
export const SWATCH_MAP = {
  slate: "bg-slate-400",
  gray: "bg-gray-400",
  red: "bg-red-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  yellow: "bg-yellow-500",
  lime: "bg-lime-500",
  green: "bg-green-500",
  emerald: "bg-emerald-500",
  teal: "bg-teal-500",
  cyan: "bg-cyan-500",
  sky: "bg-sky-500",
  blue: "bg-blue-500",
  indigo: "bg-indigo-500",
  violet: "bg-violet-500",
  purple: "bg-purple-500",
  fuchsia: "bg-fuchsia-500",
  pink: "bg-pink-500",
  rose: "bg-rose-500",
  brand: "bg-brand-600",
  default: "bg-slate-400",
};

/**
 * Resolve a color token to its Tailwind classes. Returns the "default"
 * entry when the token is unknown — the UI never breaks on bad input.
 */
export function resolveColor(token, { isbackground = true } = {}) {
  const map = isbackground ? COLOR_MAP : SOLID_COLOR_MAP;
  if (!token) return map.default;
  return map[token] ?? map.default;
}

export function resolveSwatch(token) {
  if (!token) return SWATCH_MAP.default;
  return SWATCH_MAP[token] ?? SWATCH_MAP.default;
}

/** Ordered list for color-picker UIs. */
export const COLOR_OPTIONS = Object.keys(COLOR_MAP).filter(
  (k) => k !== "default"
);
