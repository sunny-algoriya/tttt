import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  CreditCard,
  Equal,
  Gift,
  Landmark,
  Loader2,
  MoreHorizontal,
  Plus,
  Receipt,
  Search,
  Trash2,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import { listAccounts } from "../api/accounts.js";
import {
  createCategory,
  createSubcategory,
  listCategories,
  listSubcategories,
} from "../api/categories.js";
import { createPerson, listPeople } from "../api/people.js";
import {
  createTransaction,
  updateTransaction,
} from "../api/transactions.js";
import { resolveMediaUrl } from "../api/client.js";
import CategoryIcon from "./CategoryIcon.jsx";
import { apiErrorMessage } from "../utils/format.js";
import { normalizeItemPeopleIds } from "../utils/peopleRefs.js";

const ACCOUNT_ICON = {
  bank: Landmark,
  wallet: Wallet,
  credit_card: CreditCard,
};

// Same trio + palette used by TransactionItem so the form matches the list.
const TYPE_OPTIONS = [
  {
    value: "expense",
    label: "Expense",
    icon: ArrowUpRight,
    chip: "bg-rose-100 text-rose-600",
    selected: "border-rose-500 bg-rose-50 text-rose-700 ring-1 ring-rose-500",
  },
  {
    value: "income",
    label: "Income",
    icon: ArrowDownRight,
    chip: "bg-emerald-100 text-emerald-600",
    selected:
      "border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500",
  },
  {
    value: "transfer",
    label: "Transfer",
    icon: ArrowLeftRight,
    chip: "bg-sky-100 text-sky-600",
    selected: "border-sky-500 bg-sky-50 text-sky-700 ring-1 ring-sky-500",
  },
];

const PURPOSE_OPTIONS = [
  {
    value: "personal",
    label: "Personal",
    icon: User,
    chip: "bg-indigo-100 text-indigo-600",
    selected: "border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500",
  },
  {
    value: "split",
    label: "Split",
    icon: Users,
    chip: "bg-violet-100 text-violet-600",
    selected: "border-violet-500 bg-violet-50 text-violet-700 ring-1 ring-violet-500",
  },
  {
    value: "gift",
    label: "Gift",
    icon: Gift,
    chip: "bg-amber-100 text-amber-600",
    selected: "border-amber-500 bg-amber-50 text-amber-700 ring-1 ring-amber-500",
  },
  { value: "transfer", label: "Money Movement" },
];

/**
 * A <select> with a built-in "create new" affordance.
 * Click the + button to reveal an inline input; on save, calls onCreate(name),
 * pushes the result into options upstream, and auto-selects it.
 */
function CreatableSelect({
  value,
  onChange,
  options,
  placeholder = "—",
  disabled = false,
  onCreate,
  createTitle = "Add new",
  disabledHint,
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => String(o.label).toLowerCase().includes(q));
  }, [options, search]);

  const selectedOption =
    value === "" || value == null
      ? null
      : options.find((o) => String(o.id) === String(value)) ?? null;
  const selectOptions =
    selectedOption &&
    !filteredOptions.some((o) => String(o.id) === String(selectedOption.id))
      ? [selectedOption, ...filteredOptions]
      : filteredOptions;

  const cancel = () => {
    setAdding(false);
    setDraft("");
  };

  const submit = async (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const name = draft.trim();
    if (!name) return;
    setBusy(true);
    try {
      const created = await onCreate(name);
      if (created?.id != null) onChange(String(created.id));
      cancel();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex items-stretch gap-1">
        <div className="flex-1 space-y-1">
          <input
            className="input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            disabled={disabled || adding}
          />
          <select
            className="input"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled || adding}
          >
            <option value="">{disabled && disabledHint ? disabledHint : placeholder}</option>
            {selectOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => (adding ? cancel() : setAdding(true))}
          disabled={disabled}
          className={`grid w-9 shrink-0 place-items-center rounded-lg border text-sm transition ${
            adding
              ? "border-brand-500 bg-brand-50 text-brand-700"
              : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          } disabled:cursor-not-allowed disabled:opacity-50`}
          title={adding ? "Cancel" : createTitle}
        >
          {adding ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </button>
      </div>
      {adding && (
        <div className="mt-1 flex items-center gap-1">
          <input
            autoFocus
            className="input"
            placeholder="New name…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit(e);
              else if (e.key === "Escape") cancel();
            }}
          />
          <button
            type="button"
            onClick={submit}
            disabled={busy || !draft.trim()}
            className="grid h-[38px] w-9 shrink-0 place-items-center rounded-lg bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-60"
            title="Save"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
          </button>
        </div>
      )}
    </>
  );
}

/** Multi-select which transaction participants share this line amount (expenses only). */
function ItemParticipantShares({
  participantIds,
  peopleById,
  selectedIds,
  idx,
  setItem,
}) {
  const selected = useMemo(() => new Set(selectedIds.map(String)), [selectedIds]);

  return (
    <div>
      <label className="label">Shared between</label>
      <p className="mb-2 text-xs text-slate-500">
        {
          "Toggle people from this transaction's participant list; the line amount is split evenly in spend summaries."
        }
      </p>
      <div className="flex flex-wrap gap-2">
        {participantIds.map((pid) => {
          const person = peopleById.get(String(pid));
          if (!person) return null;
          const on = selected.has(String(pid));
          return (
            <button
              key={pid}
              type="button"
              onClick={() => {
                const next = new Set(selectedIds.map(String));
                const key = String(pid);
                if (next.has(key)) next.delete(key);
                else next.add(key);
                setItem(idx, { people: Array.from(next) });
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-left text-xs font-medium transition ${
                on
                  ? "border-brand-500 bg-brand-50 text-brand-800 ring-1 ring-brand-500"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {person.avatar ? (
                <img
                  src={resolveMediaUrl(person.avatar)}
                  alt=""
                  className="h-5 w-5 shrink-0 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700">
                  {(person.name?.[0] ?? "?").toUpperCase()}
                </span>
              )}
              <span className="max-w-[10rem] truncate">{person.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Body of an item-list card: name/amount + category/subcategory. */
function ItemFields({
  it,
  idx,
  setItem,
  categories,
  subcategories,
  setCategories,
  setSubcategories,
  participantIds,
  txnType,
  peopleById,
}) {
  const subsForCat = subcategories.filter(
    (s) => String(s.category) === String(it.category)
  );
  const showParticipantShares =
    txnType === "expense" && participantIds.length > 0;
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <label className="label">Name</label>
          <input
            className="input"
            placeholder="e.g. Bread"
            value={it.name}
            onChange={(e) => setItem(idx, { name: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Amount</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            className="input"
            value={it.amount}
            onChange={(e) => setItem(idx, { amount: e.target.value })}
            required
          />
        </div>
      </div>
      <CategorySubcategoryFields
        it={it}
        idx={idx}
        setItem={setItem}
        categories={categories}
        subcategories={subcategories}
        setCategories={setCategories}
        setSubcategories={setSubcategories}
        subsForCat={subsForCat}
      />
      {showParticipantShares && (
        <ItemParticipantShares
          participantIds={participantIds}
          peopleById={peopleById}
          selectedIds={Array.isArray(it.people) ? it.people : []}
          idx={idx}
          setItem={setItem}
        />
      )}
    </>
  );
}

function CategorySubcategoryFields({
  it,
  idx,
  setItem,
  categories,
  subcategories,
  setCategories,
  setSubcategories,
  subsForCat,
}) {
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [subcategoryOpen, setSubcategoryOpen] = useState(false);
  const [categoryQuery, setCategoryQuery] = useState("");
  const [subcategoryQuery, setSubcategoryQuery] = useState("");

  const selectedCategory = useMemo(
    () => categories.find((c) => String(c.id) === String(it.category)) ?? null,
    [categories, it.category]
  );
  const selectedSubcategory = useMemo(
    () => subsForCat.find((s) => String(s.id) === String(it.subcategory)) ?? null,
    [subsForCat, it.subcategory]
  );
  // Sync labels from ids using primitives only — avoids wiping the search text when
  // `categories` / list instances get new references (same ids and names).
  const resolvedCategoryLabel = useMemo(() => {
    if (!it.category) return "";
    return selectedCategory?.name ?? "";
  }, [it.category, selectedCategory?.name]);
  const resolvedSubcategoryLabel = useMemo(() => {
    if (!it.subcategory) return "";
    return selectedSubcategory?.name ?? "";
  }, [it.subcategory, selectedSubcategory?.name]);
  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return categories.slice(0, 30);
    return categories.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 30);
  }, [categories, categoryQuery]);
  const filteredSubcategories = useMemo(() => {
    const q = subcategoryQuery.trim().toLowerCase();
    if (!q) return subsForCat.slice(0, 30);
    return subsForCat.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 30);
  }, [subsForCat, subcategoryQuery]);

  useEffect(() => {
    setCategoryQuery(resolvedCategoryLabel);
  }, [resolvedCategoryLabel]);

  useEffect(() => {
    setSubcategoryQuery(resolvedSubcategoryLabel);
  }, [resolvedSubcategoryLabel]);

  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="label">Category</label>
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
                setItem(idx, { category: "", subcategory: "" });
                return;
              }
              const match = categories.find(
                (c) => c.name.trim().toLowerCase() === next.trim().toLowerCase()
              );
              if (match) setItem(idx, { category: String(match.id), subcategory: "" });
            }}
          />
          {categoryOpen && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setItem(idx, { category: "", subcategory: "" });
                  setCategoryQuery("");
                  setCategoryOpen(false);
                }}
              >
                No category
              </button>
              {filteredCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setItem(idx, { category: String(c.id), subcategory: "" });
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
              {categoryQuery.trim() &&
                !categories.some(
                  (c) =>
                    c.name.trim().toLowerCase() === categoryQuery.trim().toLowerCase()
                ) && (
                  <button
                    type="button"
                    className="flex w-full items-center justify-between border-t border-slate-100 px-3 py-2 text-left text-sm font-medium text-brand-700 hover:bg-brand-50"
                    onMouseDown={async (e) => {
                      e.preventDefault();
                      const created = await createCategory({ name: categoryQuery.trim() });
                      setCategories((cs) => [...cs, created]);
                      setItem(idx, { category: String(created.id), subcategory: "" });
                      setCategoryQuery(created.name);
                      setCategoryOpen(false);
                      toast.success(`Category "${created.name}" added`);
                    }}
                  >
                    <span className="truncate">Create "{categoryQuery.trim()}"</span>
                    <Plus className="h-4 w-4" />
                  </button>
                )}
            </div>
          )}
        </div>
      </div>
      <div>
        <label className="label">
          Subcategory
        </label>
        <div className="relative">
          <input
            className="input"
            placeholder="Subcategory"
            value={subcategoryQuery}
            onFocus={() => setSubcategoryOpen(true)}
            onBlur={() => setTimeout(() => setSubcategoryOpen(false), 120)}
            onChange={(e) => {
              const next = e.target.value;
              setSubcategoryQuery(next);
              setSubcategoryOpen(true);
              if (!next.trim()) {
                setItem(idx, { subcategory: "" });
                return;
              }
              const match = subsForCat.find(
                (s) => s.name.trim().toLowerCase() === next.trim().toLowerCase()
              );
              if (match) setItem(idx, { subcategory: String(match.id) });
            }}
          />
          {subcategoryOpen && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setItem(idx, { subcategory: "" });
                  setSubcategoryQuery("");
                  setSubcategoryOpen(false);
                }}
              >
                No subcategory
              </button>
              {filteredSubcategories.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setItem(idx, { subcategory: String(s.id) });
                    setSubcategoryQuery(s.name);
                    setSubcategoryOpen(false);
                  }}
                >
                  <span className="truncate">{s.name}</span>
                </button>
              ))}
              {subcategoryQuery.trim() &&
                !subsForCat.some(
                  (s) =>
                    s.name.trim().toLowerCase() ===
                    subcategoryQuery.trim().toLowerCase()
                ) && (
                  <button
                    type="button"
                    className="flex w-full items-center justify-between border-t border-slate-100 px-3 py-2 text-left text-sm font-medium text-brand-700 hover:bg-brand-50"
                    onMouseDown={async (e) => {
                      e.preventDefault();
                      let categoryId = Number(it.category);
                      if (!categoryId) {
                        const fallbackCategory =
                          categories.find((c) => c.name.toLowerCase() === "general") ??
                          (await createCategory({ name: "General" }));
                        if (!categories.some((c) => c.id === fallbackCategory.id)) {
                          setCategories((cs) => [...cs, fallbackCategory]);
                        }
                        categoryId = Number(fallbackCategory.id);
                        setItem(idx, { category: String(categoryId) });
                        toast.success(`Using category "${fallbackCategory.name}"`);
                      }
                      const created = await createSubcategory({
                        name: subcategoryQuery.trim(),
                        category: categoryId,
                      });
                      setSubcategories((ss) => [...ss, created]);
                      setItem(idx, { subcategory: String(created.id) });
                      setSubcategoryQuery(created.name);
                      setSubcategoryOpen(false);
                      toast.success(`Subcategory "${created.name}" added`);
                    }}
                  >
                    <span className="truncate">Create "{subcategoryQuery.trim()}"</span>
                    <Plus className="h-4 w-4" />
                  </button>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PersonPickerField({
  value,
  onChange,
  people,
  setPeople,
  placeholder = "Pick a person",
  allowEmpty = false,
  emptyLabel = "You (default)",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(() => {
    if (value === "" || value == null) return null;
    return people.find((p) => String(p.id) === String(value)) ?? null;
  }, [people, value]);

  useEffect(() => {
    if (value === "" || value == null) {
      setQuery(allowEmpty ? emptyLabel : "");
      return;
    }
    setQuery(selected?.name ?? "");
  }, [value, selected, allowEmpty, emptyLabel]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return people.slice(0, 30);
    return people.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 30);
  }, [people, query]);

  const canCreate =
    query.trim() &&
    !people.some((p) => p.name.trim().toLowerCase() === query.trim().toLowerCase());

  return (
    <div className="relative">
      <div className="relative">
        {selected && (
          <span className="pointer-events-none absolute inset-y-0 left-2 flex items-center">
            {selected.avatar ? (
              <img
                src={resolveMediaUrl(selected.avatar)}
                alt={selected.name}
                className="h-5 w-5 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-200 text-[10px] font-semibold text-slate-700">
                {selected.name?.[0]?.toUpperCase() || "P"}
              </span>
            )}
          </span>
        )}
        <input
          className={`input ${selected ? "pl-10" : ""}`}
          placeholder={placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setOpen(true);
            if (!next.trim()) onChange("");
            const match = people.find(
              (p) => p.name.trim().toLowerCase() === next.trim().toLowerCase()
            );
            if (match) onChange(String(match.id));
          }}
        />
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {allowEmpty && (
            <button
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange("");
                setQuery(emptyLabel);
                setOpen(false);
              }}
            >
              {emptyLabel}
            </button>
          )}
          {filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(String(p.id));
                setQuery(p.name);
                setOpen(false);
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
          {canCreate && (
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 border-t border-slate-100 px-3 py-2 text-left text-sm font-medium text-brand-700 hover:bg-brand-50"
              onMouseDown={async (e) => {
                e.preventDefault();
                const created = await createPerson({ name: query.trim() });
                setPeople((ps) => [...ps, created]);
                onChange(String(created.id));
                setQuery(created.name);
                setOpen(false);
                toast.success(`Added "${created.name}"`);
              }}
            >
              <span className="truncate">Create "{query.trim()}"</span>
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ItemRowEditor({
  it,
  idx,
  isPersonMode,
  peopleById,
  participantIds,
  txnType,
  people,
  setPeople,
  setItem,
  removeItem,
  categories,
  subcategories,
  setCategories,
  setSubcategories,
}) {
  const headerTitle = isPersonMode
    ? peopleById.get(String(it.person))?.name ?? "Pick a person"
    : it.name?.trim() || "Untitled item";

  return (
    <div className="overflow-visible rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
            {idx + 1}
          </span>
          <span className="truncate text-sm font-medium text-slate-700">{headerTitle}</span>
          {Number(it.amount) > 0 && (
            <span className="badge bg-slate-100 text-slate-600 ml-1 shrink-0">
              {Number(it.amount).toFixed(2)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => removeItem(idx)}
          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          title={isPersonMode ? "Remove person" : "Remove item"}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-4">
        {isPersonMode ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="label">Person</label>
                <PersonPickerField
                  value={it.person}
                  onChange={(val) => setItem(idx, { person: val })}
                  people={people}
                  setPeople={setPeople}
                />
              </div>
              <div>
                <label className="label">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  className="input"
                  value={it.amount}
                  onChange={(e) => setItem(idx, { amount: e.target.value })}
                  required
                />
              </div>
            </div>
          </div>
        ) : (
          <ItemFields
            it={it}
            idx={idx}
            setItem={setItem}
            categories={categories}
            subcategories={subcategories}
            setCategories={setCategories}
            setSubcategories={setSubcategories}
            participantIds={participantIds}
            txnType={txnType}
            peopleById={peopleById}
          />
        )}
      </div>
    </div>
  );
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const emptyItem = () => ({
  name: "",
  amount: "",
  category: "",
  subcategory: "",
  person: "",
  people: [],
});

const detectBreakdownMode = (initial) => {
  if (initial?.txn_type === "transfer") return "roundtrip";
  return "items";
};

// Distribute `total` evenly across `items`, rounded to 2 dp. The last row
// absorbs any rounding remainder so the splits always sum to exactly `total`.
const distributeEqually = (items, totalLike) => {
  const total = Number(totalLike) || 0;
  const n = items.length;
  if (n === 0) return items;
  if (total <= 0) return items.map((it) => ({ ...it, amount: "" }));
  const each = Math.floor((total / n) * 100) / 100;
  const last = +(total - each * (n - 1)).toFixed(2);
  return items.map((it, i) => ({
    ...it,
    amount: i === n - 1 ? last.toFixed(2) : each.toFixed(2),
  }));
};

export default function TransactionForm({ initial, onSaved, onCancel }) {
  const [accounts, setAccounts] = useState([]);
  const [people, setPeople] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  const [form, setForm] = useState({
    account: initial?.account ?? "",
    paid_by: initial?.paid_by ?? "",
    participants: (initial?.participants ?? []).map((id) => String(id)),
    txn_type: initial?.txn_type ?? "expense",
    purpose:
      initial?.purpose ??
      (initial?.txn_type === "transfer" ? "transfer" : "personal"),
    txn_date: initial?.txn_date ?? todayIso(),
    description: initial?.description ?? "",
    amount: initial?.amount ?? "",
    ref_no: initial?.ref_no ?? "",
    breakdown_mode: detectBreakdownMode(initial),
    items:
      initial?.items?.map((it) => ({
        ...emptyItem(),
        ...it,
        category: it.category ?? "",
        subcategory: it.subcategory ?? "",
        person: it.person ?? "",
        people: normalizeItemPeopleIds(it),
        amount: String(it.amount ?? ""),
      })) ?? [],
  });
  const [saving, setSaving] = useState(false);
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [accountSearch, setAccountSearch] = useState("");
  const [participantSearch, setParticipantSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [a, p, c, s] = await Promise.all([
          listAccounts({ page_size: 200 }),
          listPeople({ page_size: 200 }),
          listCategories({ page_size: 200 }),
          listSubcategories({ page_size: 500 }),
        ]);
        setAccounts(a?.results ?? a ?? []);
        setPeople(p?.results ?? p ?? []);
        setCategories(c?.results ?? c ?? []);
        setSubcategories(s?.results ?? s ?? []);
      } catch (e) {
        toast.error(apiErrorMessage(e));
      }
    })();
  }, []);

  useEffect(() => {
    const allowed = new Set(form.participants.map(String));
    setForm((f) => ({
      ...f,
      items: f.items.map((it) => ({
        ...it,
        people: (Array.isArray(it.people) ? it.people : []).filter((id) =>
          allowed.has(String(id))
        ),
      })),
    }));
  }, [form.participants]);

  useEffect(() => {
    if (form.txn_type !== "transfer" && form.breakdown_mode === "roundtrip") {
      setForm((f) => ({ ...f, breakdown_mode: "items", items: [] }));
    }
  }, [form.txn_type, form.breakdown_mode]);

  useEffect(() => {
    if (form.txn_type === "transfer" && form.purpose !== "transfer") {
      setForm((f) => ({ ...f, purpose: "transfer" }));
      return;
    }
    if (form.txn_type !== "expense" && (form.purpose === "split" || form.purpose === "gift")) {
      setForm((f) => ({ ...f, purpose: "personal" }));
    }
  }, [form.txn_type, form.purpose]);

  useEffect(() => {
    if (form.purpose === "transfer" && form.breakdown_mode !== "roundtrip") {
      setForm((f) => ({ ...f, breakdown_mode: "roundtrip", items: [] }));
      return;
    }
    if ((form.purpose === "personal" || form.purpose === "gift") && form.breakdown_mode !== "items") {
      setForm((f) => ({ ...f, breakdown_mode: "items", items: [] }));
      return;
    }
  }, [form.purpose, form.breakdown_mode]);

  useEffect(() => {
    if (form.txn_type === "income" && !form.paid_by && people.length > 0) {
      setForm((f) => ({ ...f, paid_by: String(people[0].id) }));
    }
  }, [form.txn_type, form.paid_by, people]);

  // Roundtrip semantics:
  // - paid_by empty (You paid): each row's person is "who you gave to".
  // - paid_by set (friend paid): treat each row as "you got from them" and
  //   keep row person fixed to paid_by for consistency.
  useEffect(() => {
    if (form.txn_type !== "transfer") return;
    if (form.breakdown_mode !== "roundtrip") return;
    if (!form.paid_by) return;

    const fixedPersonId = form.paid_by;
    setForm((f) => ({
      ...f,
      items: (f.items || []).map((it) => ({ ...it, person: fixedPersonId })),
    }));
  }, [form.txn_type, form.breakdown_mode, form.paid_by]);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleParticipant = (personId) =>
    setForm((f) => {
      const id = String(personId);
      const has = f.participants.includes(id);
      return {
        ...f,
        participants: has
          ? f.participants.filter((p) => p !== id)
          : [...f.participants, id],
      };
    });
  const isRoundtripMode = form.breakdown_mode === "roundtrip";
  const isPersonMode = isRoundtripMode;
  const setItem = (idx, patch) =>
    setForm((f) => ({
      ...f,
      items: f.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  const addItem = () =>
    setForm((f) => {
      const sharedCategory = f.items?.[0]?.category ?? "";
      const sharedSubcategory = f.items?.[0]?.subcategory ?? "";
      const sharedPeople = Array.isArray(f.items?.[0]?.people)
        ? [...f.items[0].people]
        : [];
      const next = [
        ...f.items,
        {
          ...emptyItem(),
          category: sharedCategory,
          subcategory: sharedSubcategory,
          people: sharedPeople,
        },
      ];
      return {
        ...f,
        items: next,
      };
    });
  const removeItem = (idx) =>
    setForm((f) => {
      const next = f.items.filter((_, i) => i !== idx);
      return {
        ...f,
        items: next,
      };
    });

  // Switching modes wipes line items: an item-list row (e.g. "Bread, ₹40")
  // doesn't translate to a person-share row and vice-versa, so we don't try
  // to coerce them.
  const setMode = (next) =>
    setForm((f) => {
      if (f.breakdown_mode === next) return f;
      let nextPurpose = f.purpose;
      if (next === "split" && f.txn_type === "expense") nextPurpose = "split";
      if (next === "roundtrip" && f.txn_type === "transfer") nextPurpose = "transfer";
      if (next === "items" && (f.purpose === "split" || f.purpose === "transfer")) {
        nextPurpose = f.txn_type === "transfer" ? "transfer" : "personal";
      }
      return { ...f, breakdown_mode: next, purpose: nextPurpose, items: [] };
    });

  const peopleById = useMemo(() => {
    const m = new Map();
    for (const p of people) m.set(String(p.id), p);
    return m;
  }, [people]);

  const defaultAccounts = useMemo(
    () => accounts.filter((a) => !!a.is_default),
    [accounts]
  );
  const selectedAccount = useMemo(
    () => accounts.find((a) => String(a.id) === String(form.account)),
    [accounts, form.account]
  );
  const visibleAccounts = useMemo(() => {
    if (
      selectedAccount &&
      !defaultAccounts.some((a) => String(a.id) === String(selectedAccount.id))
    ) {
      return [...defaultAccounts, selectedAccount];
    }
    return defaultAccounts;
  }, [defaultAccounts, selectedAccount]);
  const searchedAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    const pool = accounts.filter(
      (a) => !defaultAccounts.some((d) => String(d.id) === String(a.id))
    );
    if (!q) return pool;
    return pool.filter((a) => a.name.toLowerCase().includes(q));
  }, [accounts, defaultAccounts, accountSearch]);
  const searchedParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    if (!q) return [];
    return people.filter((p) => p.name.toLowerCase().includes(q));
  }, [people, participantSearch]);

  const itemsTotal = useMemo(
    () =>
      form.items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0),
    [form.items]
  );
  const txnAmount = Number(form.amount) || 0;
  const itemsValid =
    form.items.length === 0 || Math.abs(itemsTotal - txnAmount) < 0.005;

  const splitCategoryId = form.items?.[0]?.category ?? "";
  const splitSubcategoryId = form.items?.[0]?.subcategory ?? "";
  const subsForSplitCat = subcategories.filter(
    (s) => String(s.category) === String(splitCategoryId)
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!form.account) return toast.error("Select an account");
    if (txnAmount <= 0) return toast.error("Amount must be > 0");
    if (form.txn_type === "income" && !form.paid_by)
      return toast.error("For income, select who paid you.");
    if (
      isRoundtripMode &&
      form.items.some((it) => it.person === "" || it.person == null)
    ) {
      return toast.error("Pick a person for every roundtrip row");
    }
    if (!itemsValid)
      return toast.error(
        `${isPersonMode ? (isRoundtripMode ? "Roundtrip" : "Splits") : "Items"} total (${itemsTotal.toFixed(2)}) must equal amount (${txnAmount.toFixed(2)})`
      );

    const payload = {
      account: Number(form.account),
      paid_by: form.paid_by === "" ? null : Number(form.paid_by),
      txn_type: form.txn_type,
      purpose: form.purpose,
      txn_date: form.txn_date,
      description: form.description || "",
      amount: String(txnAmount.toFixed(2)),
      ref_no: form.ref_no || "",
    };
    if (form.items.length > 0) {
      payload.items = form.items.map((it) => {
        const out = {
          name:
            it.name ||
            (isPersonMode
              ? peopleById.get(String(it.person))?.name ?? ""
              : ""),
          amount: String(Number(it.amount).toFixed(2)),
        };
        if (isPersonMode) {
          // Person-based modes (roundtrip): row is tied to a person.
          out.person = Number(it.person);
        } else {
          // Item-list mode: row is a line item (name/category/subcategory).
          if (it.category !== "") out.category = Number(it.category);
          if (it.subcategory !== "") out.subcategory = Number(it.subcategory);
          const shareIds = Array.from(
            new Set(
              (Array.isArray(it.people) ? it.people : [])
                .map((id) => Number(id))
                .filter((id) => Number.isFinite(id) && id > 0)
            )
          );
          if (shareIds.length > 0) out.people = shareIds;
        }
        return out;
      });
    }
    if (form.txn_type === "expense" && isPersonMode) {
      const ids = Array.from(new Set(form.participants.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)));
      const itemIds = form.items
        .map((it) => Number(it.person))
        .filter((id) => Number.isFinite(id) && id > 0);
      const merged = Array.from(new Set([...ids, ...itemIds]));
      if (merged.length > 0) payload.participants = merged;
    } else if (form.txn_type === "expense") {
      const ids = Array.from(new Set(form.participants.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id > 0)));
      const itemShareIds = form.items.flatMap((it) =>
        (Array.isArray(it.people) ? it.people : [])
          .map((id) => Number(id))
          .filter((id) => Number.isFinite(id) && id > 0)
      );
      const merged = Array.from(new Set([...ids, ...itemShareIds]));
      if (merged.length > 0) payload.participants = merged;
    }

    setSaving(true);
    try {
      const saved = initial?.id
        ? await updateTransaction(initial.id, payload)
        : await createTransaction(payload);
      toast.success(initial?.id ? "Transaction updated" : "Transaction created");
      onSaved?.(saved);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
        <div className="sm:col-span-6">
          <label className="label">Account</label>
          {accounts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs text-slate-500">
              Loading accounts…
            </div>
          ) : (
            <div className="space-y-2">
              <div
                role="radiogroup"
                aria-label="Account"
                className="flex flex-wrap items-center gap-2"
              >
                {(visibleAccounts.length > 0 ? visibleAccounts : accounts).map((a) => {
                const isSelected = String(form.account) === String(a.id);
                const logoSrc = resolveMediaUrl(a.logo);
                const Icon = ACCOUNT_ICON[a.account_type] ?? Wallet;
                const isCredit = a.account_type === "credit_card";
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setField("account", String(a.id))}
                    title={a.name}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
                      isSelected
                        ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {logoSrc ? (
                      <img
                        src={logoSrc}
                        alt=""
                        className="h-7 w-14 shrink-0 rounded-md border border-slate-200 bg-white object-contain"
                      />
                    ) : (
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                          isCredit
                            ? "bg-rose-100 text-rose-600"
                            : "bg-brand-100 text-brand-700"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                    )}
                    <span
                      className={`max-w-[10rem] truncate text-sm font-medium ${
                        isSelected ? "text-brand-800" : "text-slate-700"
                      }`}
                    >
                      {a.name}
                    </span>
                  </button>
                );
              })}
                <button
                  type="button"
                  onClick={() => setAccountPickerOpen((v) => !v)}
                  className={`grid h-10 w-10 place-items-center rounded-xl border transition ${
                    accountPickerOpen
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                  }`}
                  title="Search other accounts"
                  aria-label="Search other accounts"
                >
                  <MoreHorizontal className="h-5 w-5" />
                </button>
              </div>
              {accountPickerOpen && (
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      className="input pl-9"
                      placeholder="Search account..."
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                    />
                  </div>
                  <div className="mt-2 max-h-40 space-y-1 overflow-auto pr-1">
                    {searchedAccounts.length === 0 ? (
                      <p className="px-1 py-2 text-xs text-slate-400">
                        No matching accounts.
                      </p>
                    ) : (
                      searchedAccounts.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => {
                            setField("account", String(a.id));
                            setAccountPickerOpen(false);
                            setAccountSearch("");
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                        >
                          <span className="truncate">{a.name}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="sm:col-span-6">
          <label className="label">
            Paid by <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <PersonPickerField
            value={form.paid_by}
            onChange={(val) => setField("paid_by", val)}
            people={people}
            setPeople={setPeople}
            placeholder="Pick who paid"
            allowEmpty={form.txn_type !== "income"}
            emptyLabel="You (default)"
          />
        </div>
        
        <div className="sm:col-span-6">
          <label className="label">Type</label>
          <div
            role="radiogroup"
            aria-label="Transaction type"
            className="grid grid-cols-3 gap-2"
          >
            {TYPE_OPTIONS.map(({ value, label, icon: TIcon, chip, selected }) => {
              const isSelected = form.txn_type === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setField("txn_type", value)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-500 ${
                    isSelected
                      ? selected
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${chip}`}
                  >
                    <TIcon className="h-4 w-4" />
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        {form.txn_type === "expense" && (
          <div className="sm:col-span-6">
            <label className="label">Purpose</label>
            <div
              role="radiogroup"
              aria-label="Transaction purpose"
              className="grid grid-cols-3 gap-2"
            >
              {PURPOSE_OPTIONS.filter((p) => p.value !== "transfer").map(
                ({ value, label, icon: PIcon, chip, selected }) => {
                  const isSelected = form.purpose === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setField("purpose", value)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-500 ${
                        isSelected
                          ? selected
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${chip}`}
                      >
                        <PIcon className="h-4 w-4" />
                      </span>
                      {label}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}
        {form.txn_type === "expense" && (
        <div className="sm:col-span-6">
          <label className="label">
            Participants <span className="font-normal text-slate-400">(optional)</span>
          </label>
          {people.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-500">
              No people available.
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-2 space-y-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="input pl-9"
                  placeholder="Search people to add..."
                  value={participantSearch}
                  onChange={(e) => setParticipantSearch(e.target.value)}
                />
              </div>
              {participantSearch.trim() !== "" && (
                <div className="max-h-36 space-y-1 overflow-auto pr-1">
                  {searchedParticipants.length === 0 ? (
                    <div className="space-y-1">
                      <p className="px-1 py-1.5 text-xs text-slate-400">No matching people.</p>
                      <button
                        type="button"
                        onClick={async () => {
                          const name = participantSearch.trim();
                          if (!name) return;
                          const existing = people.find(
                            (p) => p.name.toLowerCase() === name.toLowerCase()
                          );
                          const person = existing ?? (await createPerson({ name }));
                          if (!existing) {
                            setPeople((ps) => [...ps, person]);
                            toast.success(`Added "${person.name}"`);
                          }
                          toggleParticipant(person.id);
                          setParticipantSearch("");
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-brand-500 bg-brand-50 px-2 py-1.5 text-left text-xs font-medium text-brand-700 hover:bg-brand-100"
                      >
                        <span>Create "{participantSearch.trim()}"</span>
                        <span>Add</span>
                      </button>
                    </div>
                  ) : (
                    searchedParticipants.map((p) => {
                      const selected = form.participants.includes(String(p.id));
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            toggleParticipant(p.id);
                            setParticipantSearch("");
                          }}
                          className={`flex w-full items-center justify-between rounded-lg border px-2 py-1.5 text-left text-xs font-medium transition ${
                            selected
                              ? "border-brand-500 bg-brand-50 text-brand-700"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{p.name}</span>
                          <span>{selected ? "Selected" : "Add"}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {form.participants.length === 0 ? (
                  <span className="text-xs text-slate-400">No participants selected.</span>
                ) : (
                  form.participants.map((id) => {
                    const person = peopleById.get(String(id));
                    if (!person) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleParticipant(id)}
                        className="rounded-lg border border-brand-500 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
                        title="Remove participant"
                      >
                        {person.name} x
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
        )}
        <div className="sm:col-span-2">
          <label className="label">Date</label>
          <input
            type="date"
            className="input"
            value={form.txn_date}
            onChange={(e) => setField("txn_date", e.target.value)}
            required
            max={new Date().toISOString().slice(0, 10)}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Amount</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            className="input"
            value={form.amount}
            onChange={(e) => setField("amount", e.target.value)}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">
            Ref no.{" "}
            <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input
            className="input"
            value={form.ref_no}
            onChange={(e) => setField("ref_no", e.target.value)}
            placeholder="UBR-9921"
          />
        </div>
        <div className="sm:col-span-6">
          <label className="label">Description</label>
          <input
            className="input"
            value={form.description}
            onChange={(e) => setField("description", e.target.value)}
            placeholder="e.g. Uber with friends"
          />
        </div>
      </div>

      {/* Items / Roundtrip */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
            <div className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-slate-900 shadow-sm">
              <Receipt className="h-3.5 w-3.5" />
              {form.txn_type === "transfer" ? "Roundtrip" : "Items"}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={addItem}
              className="btn-secondary"
              title={isPersonMode ? "Add person" : "Add item"}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-slate-500">
            {isRoundtripMode
              ? "Roundtrip mode: add person-wise rows and amounts (you gave money or friend gave money)."
              : form.purpose === "gift"
              ? "Gift mode: no settlement is calculated for these items."
              : form.txn_type === "transfer"
              ? "Optional. For transfers, use roundtrip direction: you gave money to a friend or a friend gave money to you."
              : "Optional. If used, items must sum to the transaction amount."}
          </p>
        </div>

        {form.items.length > 0 && (
          <div className="space-y-3">
            {form.items.map((it, idx) => (
              <ItemRowEditor
                key={idx}
                it={it}
                idx={idx}
                isPersonMode={isPersonMode}
                peopleById={peopleById}
                participantIds={form.participants}
                txnType={form.txn_type}
                people={people}
                setPeople={setPeople}
                setItem={setItem}
                removeItem={removeItem}
                categories={categories}
                subcategories={subcategories}
                setCategories={setCategories}
                setSubcategories={setSubcategories}
              />
            ))}

            {/* Total bar */}
            <div
              className={`sticky bottom-0 -mx-1 flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm shadow-sm backdrop-blur ${
                itemsValid
                  ? "border-emerald-200 bg-emerald-50/95 text-emerald-700"
                  : "border-rose-200 bg-rose-50/95 text-rose-700"
              }`}
            >
            
              <span className="font-semibold tabular-nums">
                {itemsTotal.toFixed(2)} / {txnAmount.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          className="btn-secondary w-full sm:w-auto"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn-primary w-full sm:w-auto"
          disabled={saving}
        >
          {saving
            ? "Saving…"
            : initial?.id
            ? "Save changes"
            : "Create transaction"}
        </button>
      </div>
    </form>
  );
}
