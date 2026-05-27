import { useCallback, useMemo, useState } from "react";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";

import useFetch from "../hooks/useFetch.js";
import {
  createCategory,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  listCategories,
  listSubcategories,
  updateCategory,
  updateSubcategory,
} from "../api/categories.js";
import CategoryIcon from "../components/CategoryIcon.jsx";
import ColorPicker from "../components/ColorPicker.jsx";
import EmptyState from "../components/EmptyState.jsx";
import IconPicker from "../components/IconPicker.jsx";
import Modal from "../components/Modal.jsx";
import Spinner from "../components/Spinner.jsx";
import { apiErrorMessage } from "../utils/format.js";

const EMPTY_CAT = {
  open: false,
  editing: null,
  name: "",
  icon: "default",
  color: "slate",
  isbackground: true,
};

const EMPTY_SUB = {
  open: false,
  editing: null,
  name: "",
  category: null,
  icon: "",
  color: "",
  isbackground: false,
};

export default function Categories() {
  const fetchAll = useCallback(async () => {
    const [cats, subs] = await Promise.all([
      listCategories({ page_size: 200 }),
      listSubcategories({ page_size: 500 }),
    ]);
    return {
      categories: cats?.results ?? cats ?? [],
      subcategories: subs?.results ?? subs ?? [],
    };
  }, []);
  const { data, loading, refetch } = useFetch(fetchAll, []);

  const [activeId, setActiveId] = useState(null);
  const [catModal, setCatModal] = useState(EMPTY_CAT);
  const [subModal, setSubModal] = useState(EMPTY_SUB);
  const [saving, setSaving] = useState(false);

  const cats = data?.categories ?? [];
  const subs = data?.subcategories ?? [];

  const subsByCat = useMemo(() => {
    const map = new Map();
    for (const s of subs) {
      const arr = map.get(s.category) || [];
      arr.push(s);
      map.set(s.category, arr);
    }
    return map;
  }, [subs]);

  const active = cats.find((c) => c.id === activeId) || cats[0];

  // ---- Categories ----
  const openCatCreate = () => setCatModal({ ...EMPTY_CAT, open: true });
  const openCatEdit = (c) =>
    setCatModal({
      open: true,
      editing: c,
      name: c.name,
      icon: c.icon || "default",
      color: c.color || "slate",
      isbackground: c.isbackground ?? true,
    });

  const submitCat = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: catModal.name.trim(),
        icon: catModal.icon || null,
        color: catModal.color || null,
        isbackground: !!catModal.isbackground,
      };
      if (catModal.editing) {
        await updateCategory(catModal.editing.id, payload);
        toast.success("Category updated");
      } else {
        await createCategory(payload);
        toast.success("Category added");
      }
      setCatModal(EMPTY_CAT);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeCat = async (c) => {
    if (!confirm(`Delete "${c.name}" and its subcategories?`)) return;
    try {
      await deleteCategory(c.id);
      toast.success("Category deleted");
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  // ---- Subcategories ----
  const openSubCreate = (categoryId) =>
    setSubModal({ ...EMPTY_SUB, open: true, category: categoryId });
  const openSubEdit = (s, categoryId) =>
    setSubModal({
      open: true,
      editing: s,
      name: s.name,
      category: categoryId,
      icon: s.icon || "",
      color: s.color || "",
      isbackground: s.isbackground ?? false,
    });

  const submitSub = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: subModal.name.trim(),
        category: subModal.category,
        icon: subModal.icon || null,
        color: subModal.color || null,
        isbackground: !!subModal.isbackground,
      };
      if (subModal.editing) {
        await updateSubcategory(subModal.editing.id, payload);
        toast.success("Subcategory updated");
      } else {
        await createSubcategory(payload);
        toast.success("Subcategory added");
      }
      setSubModal(EMPTY_SUB);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeSub = async (s) => {
    if (!confirm(`Delete subcategory "${s.name}"?`)) return;
    try {
      await deleteSubcategory(s.id);
      toast.success("Subcategory deleted");
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  // Inherit visuals from parent if subcategory leaves them blank.
  const subVisualFor = (sub, parent) => ({
    icon: sub.icon || parent?.icon || "default",
    color: sub.color || parent?.color || "slate",
    isbackground: sub.isbackground ?? parent?.isbackground ?? false,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Categories</h2>
          <p className="text-sm text-slate-500">
            Organize your spending — categories with optional subcategories.
          </p>
        </div>
        <button
          onClick={openCatCreate}
          className="btn-icon-primary"
          aria-label="New category"
          title="New category"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {loading ? (
        <div className="card py-12">
          <Spinner />
        </div>
      ) : cats.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No categories yet"
            description="Create your first category like Food, Transport, or Shopping."
            action={
              <button onClick={openCatCreate} className="btn-primary">
                <Plus className="h-4 w-4" /> Add category
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Categories list */}
          <div className="card overflow-hidden p-0 lg:col-span-1">
            <div className="border-b border-slate-200 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Categories ({cats.length})
            </div>
            <ul className="divide-y divide-slate-100">
              {cats.map((c) => {
                const isActive = (active?.id ?? null) === c.id;
                const count = subsByCat.get(c.id)?.length ?? 0;
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => setActiveId(c.id)}
                      className={`flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition ${
                        isActive ? "bg-brand-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryIcon
                          icon={c.icon}
                          color={c.color}
                          isbackground={c.isbackground ?? true}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/categories/${c.id}/report`}
                            className="truncate text-sm font-semibold text-slate-900 hover:text-brand-700"
                            title="Open report"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {c.name}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {count} subcategor{count === 1 ? "y" : "ies"}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Active category detail */}
          <div className="card lg:col-span-2">
            {active && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryIcon
                      icon={active.icon}
                      color={active.color}
                      isbackground={active.isbackground ?? true}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-bold text-slate-900">
                        {active.name}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {(subsByCat.get(active.id)?.length ?? 0)} subcategories
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      className="btn-ghost px-2 py-1.5"
                      onClick={() => openCatEdit(active)}
                      title="Edit category"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      className="btn-ghost px-2 py-1.5 text-rose-600 hover:bg-rose-50"
                      onClick={() => removeCat(active)}
                      title="Delete category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-700">
                      Subcategories
                    </h4>
                    <button
                      onClick={() => openSubCreate(active.id)}
                      className="btn-icon-secondary"
                      aria-label="Add subcategory"
                      title="Add subcategory"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>

                  {(subsByCat.get(active.id) || []).length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No subcategories yet.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {subsByCat.get(active.id).map((s) => {
                        const v = subVisualFor(s, active);
                        return (
                          <li
                            key={s.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <CategoryIcon
                                icon={v.icon}
                                color={v.color}
                                isbackground={v.isbackground}
                                size="xs"
                              />
                              <span className="truncate text-sm font-medium text-slate-800">
                                {s.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => openSubEdit(s, active.id)}
                                className="btn-ghost px-2 py-1"
                                title="Edit"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => removeSub(s)}
                                className="btn-ghost px-2 py-1 text-rose-600 hover:bg-rose-50"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Category modal */}
      <Modal
        open={catModal.open}
        onClose={() => setCatModal(EMPTY_CAT)}
        title={catModal.editing ? "Edit category" : "New category"}
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setCatModal(EMPTY_CAT)}
            >
              Cancel
            </button>
            <button
              form="cat-form"
              type="submit"
              className="btn-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : catModal.editing ? "Save" : "Create"}
            </button>
          </>
        }
      >
        <form id="cat-form" onSubmit={submitCat} className="space-y-4">
          <div className="flex items-center gap-3">
            <CategoryIcon
              icon={catModal.icon}
              color={catModal.color}
              isbackground={catModal.isbackground}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <label className="label">Name</label>
              <input
                className="input"
                required
                autoFocus
                value={catModal.name}
                onChange={(e) =>
                  setCatModal({ ...catModal, name: e.target.value })
                }
                placeholder="Food"
              />
            </div>
          </div>

          <div>
            <label className="label">Color</label>
            <ColorPicker
              value={catModal.color}
              onChange={(c) => setCatModal({ ...catModal, color: c })}
            />
          </div>

          <div>
            <label className="label">Icon</label>
            <IconPicker
              value={catModal.icon}
              color={catModal.color}
              onChange={(k) => setCatModal({ ...catModal, icon: k })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={!!catModal.isbackground}
              onChange={(e) =>
                setCatModal({ ...catModal, isbackground: e.target.checked })
              }
            />
            Show with colored background
          </label>
        </form>
      </Modal>

      {/* Subcategory modal */}
      <Modal
        open={subModal.open}
        onClose={() => setSubModal(EMPTY_SUB)}
        title={subModal.editing ? "Edit subcategory" : "New subcategory"}
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setSubModal(EMPTY_SUB)}
            >
              Cancel
            </button>
            <button
              form="sub-form"
              type="submit"
              className="btn-primary"
              disabled={saving}
            >
              {saving ? "Saving…" : subModal.editing ? "Save" : "Create"}
            </button>
          </>
        }
      >
        <form id="sub-form" onSubmit={submitSub} className="space-y-4">
          <div className="flex items-center gap-3">
            <CategoryIcon
              icon={subModal.icon || "default"}
              color={subModal.color || "slate"}
              isbackground={subModal.isbackground}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <label className="label">Name</label>
              <input
                className="input"
                required
                value={subModal.name}
                onChange={(e) =>
                  setSubModal({ ...subModal, name: e.target.value })
                }
                placeholder="Snacks"
              />
            </div>
          </div>

          <div>
            <label className="label">Parent category</label>
            <select
              className="input"
              value={subModal.category ?? ""}
              onChange={(e) =>
                setSubModal({
                  ...subModal,
                  category: Number(e.target.value),
                })
              }
              required
            >
              <option value="">Select…</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">
              Color{" "}
              <span className="font-normal text-slate-400">
                (leave blank to inherit)
              </span>
            </label>
            <ColorPicker
              value={subModal.color}
              onChange={(c) =>
                setSubModal({
                  ...subModal,
                  color: subModal.color === c ? "" : c,
                })
              }
            />
          </div>

          <div>
            <label className="label">
              Icon{" "}
              <span className="font-normal text-slate-400">
                (leave blank to inherit)
              </span>
            </label>
            <IconPicker
              value={subModal.icon}
              color={subModal.color || "slate"}
              onChange={(k) =>
                setSubModal({
                  ...subModal,
                  icon: subModal.icon === k ? "" : k,
                })
              }
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={!!subModal.isbackground}
              onChange={(e) =>
                setSubModal({ ...subModal, isbackground: e.target.checked })
              }
            />
            Show with colored background
          </label>
        </form>
      </Modal>
    </div>
  );
}
