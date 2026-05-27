/** Normalize API person refs (id number or { id, name }) to string id. */
export function personRefId(raw) {
  if (raw == null || raw === "") return "";
  if (typeof raw === "object" && raw.id != null) return String(raw.id);
  return String(raw);
}

/** Client item state: list of string ids only. */
export function normalizeItemPeopleIds(it) {
  const raw = it?.people;
  if (!Array.isArray(raw) || raw.length === 0) return [];
  return raw.map((entry) => personRefId(entry)).filter(Boolean);
}
