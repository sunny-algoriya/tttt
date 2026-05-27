import { resolveIcon } from "../config/iconMap.js";
import { resolveColor } from "../config/styleMap.js";

const SIZES = {
  xs: { box: "h-7 w-7", icon: "h-3.5 w-3.5", radius: "rounded-md" },
  sm: { box: "h-8 w-8", icon: "h-4 w-4", radius: "rounded-lg" },
  md: { box: "h-10 w-10", icon: "h-5 w-5", radius: "rounded-xl" },
  lg: { box: "h-12 w-12", icon: "h-6 w-6", radius: "rounded-xl" },
  xl: { box: "h-14 w-14", icon: "h-7 w-7", radius: "rounded-2xl" },
};

/**
 * Renders an icon for any backend object that has `{ icon, color, isbackground }`.
 *
 * Props:
 * - icon, color, isbackground:    the values straight off the API
 * - size:                         "xs" | "sm" | "md" (default) | "lg" | "xl"
 * - className:                    extra classes on the wrapper
 */
export default function CategoryIcon({
  icon,
  color,
  isbackground = true,
  size = "md",
  className = "",
}) {
  const Icon = resolveIcon(icon);
  const colorClass = resolveColor(color, { isbackground });
  const dims = SIZES[size] ?? SIZES.md;

  if (isbackground) {
    return (
      <div
        className={`grid shrink-0 place-items-center ${dims.box} ${dims.radius} ${colorClass} ${className}`}
      >
        <Icon className={dims.icon} />
      </div>
    );
  }

  return (
    <Icon className={`${dims.icon} ${colorClass} shrink-0 ${className}`} />
  );
}
