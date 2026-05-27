const currencyFmtWhole = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const currencyFmtDecimal = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// Inserts exactly one space between the currency symbol and the number,
// regardless of whether the locale renders the symbol as prefix or suffix.
const NUM_PART = new Set(["integer", "group", "decimal", "fraction"]);
const withSymbolSpace = (parts) => {
  // Some locales (e.g. de-DE) already insert a (non-breaking) space literal
  // adjacent to the currency symbol. Drop those so we don't double up.
  const cleaned = parts.filter(
    (p, i) =>
      !(
        p.type === "literal" &&
        p.value.trim() === "" &&
        (parts[i - 1]?.type === "currency" ||
          parts[i + 1]?.type === "currency")
      )
  );
  return cleaned
    .map((p, i) => {
      const next = cleaned[i + 1];
      // Add a single space at the seam between the currency symbol and the
      // numeric digits — but keep things like the minus sign glued to it
      // (e.g. "-₹ 200", not "- ₹ 200").
      if (p.type === "currency" && next && NUM_PART.has(next.type)) {
        return `${p.value} `;
      }
      if (next?.type === "currency" && NUM_PART.has(p.type)) {
        return `${p.value} `;
      }
      return p.value;
    })
    .join("");
};

export const formatMoney = (n) => {
  const num = typeof n === "string" ? Number(n) : Number(n ?? 0);
  if (Number.isNaN(num)) return "—";
  // Treat sub-cent fractions as whole (e.g. 100.001 → 100) so floating-point
  // noise from string parsing doesn't cause a stray ".00" to render.
  const isWhole = Math.abs(num - Math.round(num)) < 0.005;
  const fmt = isWhole ? currencyFmtWhole : currencyFmtDecimal;
  return withSymbolSpace(fmt.formatToParts(num));
};

// Parses "YYYY-MM-DD" as a local date (avoids the UTC midnight surprise that
// shifts dates by a day in some timezones). Returns null for invalid input.
export const parseLocalDate = (d) => {
  if (!d) return null;
  if (d instanceof Date) return Number.isNaN(d.getTime()) ? null : d;
  if (typeof d !== "string") return null;
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? null : dt;
};

export const formatDate = (d) => {
  const dt = parseLocalDate(d);
  if (!dt) return d ? String(d) : "—";
  return dt.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Short weekday + day-of-month, e.g. "Mon 26".
export const formatDay = (d) => {
  const dt = parseLocalDate(d);
  if (!dt) return d ? String(d) : "—";
  const weekday = dt.toLocaleDateString(undefined, { weekday: "short" });
  return `${weekday} ${dt.getDate()}`;
};

// Returns { year, month } for a given date string.
export const formatMonthYear = (d) => {
  const dt = parseLocalDate(d);
  if (!dt) return { year: "", month: "" };
  return {
    year: String(dt.getFullYear()),
    month: dt.toLocaleString(undefined, { month: "long" }),
  };
};

// Stable group key per (year, month) — "2026-04" — preserves chronological
// ordering when the source list is already date-sorted.
export const monthKey = (d) => {
  const dt = parseLocalDate(d);
  if (!dt) return "";
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
};

export const accountTypeLabel = (t) =>
  ({
    bank: "Bank",
    wallet: "Wallet",
    credit_card: "Credit Card",
  }[t] || t);

export const txnTypeColor = (t) =>
  ({
    income: "bg-emerald-100 text-emerald-700",
    expense: "bg-rose-100 text-rose-700",
    transfer: "bg-sky-100 text-sky-700",
  }[t] || "bg-slate-100 text-slate-600");

export const apiErrorMessage = (err) => {
  const data = err?.response?.data;
  if (!data) return err?.message || "Something went wrong.";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (data.non_field_errors) return data.non_field_errors.join(" ");
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const v = data[firstKey];
    return Array.isArray(v) ? `${firstKey}: ${v.join(" ")}` : `${firstKey}: ${v}`;
  }
  return "Something went wrong.";
};
