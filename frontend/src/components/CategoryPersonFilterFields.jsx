import { useEffect, useMemo, useState } from "react";

import { resolveMediaUrl } from "../api/client.js";
import CategoryIcon from "./CategoryIcon.jsx";

export default function CategoryPersonFilterFields({
  categories = [],
  subcategories = [],
  people = [],
  category = "",
  setCategory,
  subcategory = "",
  setSubcategory,
  person = "",
  setPerson,
  showCategory = true,
  showSubcategory = true,
  showPerson = true,
  fixedCategoryId = "",
}) {
  const [categoryQuery, setCategoryQuery] = useState("");
  const [personQuery, setPersonQuery] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [personOpen, setPersonOpen] = useState(false);

  const effectiveCategoryId = showCategory ? category : fixedCategoryId;
  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.id) === String(effectiveCategoryId)) || null,
    [categories, effectiveCategoryId]
  );
  const selectedPerson = useMemo(
    () => people.find((p) => String(p.id) === String(person)) || null,
    [people, person]
  );
  const subsForCategory = useMemo(
    () =>
      effectiveCategoryId
        ? subcategories.filter((s) => String(s.category) === String(effectiveCategoryId))
        : [],
    [subcategories, effectiveCategoryId]
  );
  const filteredCategoryOptions = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return categories.slice(0, 20);
    return categories.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 20);
  }, [categories, categoryQuery]);
  const filteredPersonOptions = useMemo(() => {
    const q = personQuery.trim().toLowerCase();
    if (!q) return people.slice(0, 20);
    return people.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 20);
  }, [people, personQuery]);

  useEffect(() => {
    if (!showCategory) return;
    if (!category) {
      setCategoryQuery("");
      return;
    }
    const selected = categories.find((c) => String(c.id) === String(category));
    setCategoryQuery(selected?.name ?? "");
  }, [showCategory, category, categories]);

  useEffect(() => {
    if (!person) {
      setPersonQuery("");
      return;
    }
    const selected = people.find((p) => String(p.id) === String(person));
    setPersonQuery(selected?.name ?? "");
  }, [person, people]);

  return (
    <>
      {showCategory && (
        <div className="relative">
          <label className="mb-1 block text-xs font-medium text-slate-500">Category</label>
          <div className="relative">
            {selectedCategory && (
              <span className="pointer-events-none absolute inset-y-0 left-2 flex items-center">
                <CategoryIcon
                  icon={selectedCategory.icon}
                  color={selectedCategory.color}
                  isbackground={selectedCategory.isbackground ?? true}
                  size="xs"
                />
              </span>
            )}
            <input
              className={`input ${selectedCategory ? "pl-10" : ""}`}
              placeholder="Category"
              value={categoryQuery}
              onFocus={() => setCategoryOpen(true)}
              onBlur={() => setTimeout(() => setCategoryOpen(false), 120)}
              onChange={(e) => {
                const next = e.target.value;
                setCategoryQuery(next);
                setCategoryOpen(true);
                if (!next.trim()) {
                  setCategory("");
                  setSubcategory("");
                  return;
                }
                const match = categories.find(
                  (c) => c.name.trim().toLowerCase() === next.trim().toLowerCase()
                );
                if (match) {
                  setCategory(String(match.id));
                  setSubcategory("");
                }
              }}
            />
            {categoryOpen && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setCategory("");
                    setSubcategory("");
                    setCategoryQuery("");
                    setCategoryOpen(false);
                  }}
                >
                  All categories
                </button>
                {filteredCategoryOptions.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setCategory(String(c.id));
                      setSubcategory("");
                      setCategoryQuery(c.name);
                      setCategoryOpen(false);
                    }}
                  >
                    <CategoryIcon
                      icon={c.icon}
                      color={c.color}
                      isbackground={c.isbackground ?? true}
                      size="xs"
                    />
                    <span className="truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showSubcategory && (
        <select
          className="input"
          value={subcategory}
          onChange={(e) => setSubcategory(e.target.value)}
          disabled={subsForCategory.length === 0}
        >
          <option value="">Subcategory (optional)</option>
          {subsForCategory.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      )}

      {showPerson && (
        <div className="relative">
          <label className="mb-1 block text-xs font-medium text-slate-500">Person</label>
          <div className="relative">
            {selectedPerson && (
              <span className="pointer-events-none absolute inset-y-0 left-2 flex items-center">
                {selectedPerson.avatar ? (
                  <img
                    src={resolveMediaUrl(selectedPerson.avatar)}
                    alt={selectedPerson.name}
                    className="h-5 w-5 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700">
                    {selectedPerson.name?.[0]?.toUpperCase() || "P"}
                  </span>
                )}
              </span>
            )}
            <input
              className={`input ${selectedPerson ? "pl-10" : ""}`}
              placeholder="Person"
              value={personQuery}
              onFocus={() => setPersonOpen(true)}
              onBlur={() => setTimeout(() => setPersonOpen(false), 120)}
              onChange={(e) => {
                const next = e.target.value;
                setPersonQuery(next);
                setPersonOpen(true);
                if (!next.trim()) {
                  setPerson("");
                  return;
                }
                const match = people.find(
                  (p) => p.name.trim().toLowerCase() === next.trim().toLowerCase()
                );
                if (match) setPerson(String(match.id));
              }}
            />
            {personOpen && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setPerson("");
                    setPersonQuery("");
                    setPersonOpen(false);
                  }}
                >
                  All people
                </button>
                {filteredPersonOptions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setPerson(String(p.id));
                      setPersonQuery(p.name);
                      setPersonOpen(false);
                    }}
                  >
                    {p.avatar ? (
                      <img
                        src={resolveMediaUrl(p.avatar)}
                        alt={p.name}
                        className="h-5 w-5 rounded-full border border-slate-200 object-cover"
                      />
                    ) : (
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700">
                        {p.name?.[0]?.toUpperCase() || "P"}
                      </span>
                    )}
                    <span className="truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
