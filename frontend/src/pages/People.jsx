import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2, Upload, User, X } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";

import useFetch from "../hooks/useFetch.js";
import {
  createPerson,
  deletePerson,
  listPeople,
  updatePerson,
} from "../api/people.js";
import { resolveMediaUrl } from "../api/client.js";
import EmptyState from "../components/EmptyState.jsx";
import Modal from "../components/Modal.jsx";
import Spinner from "../components/Spinner.jsx";
import { apiErrorMessage } from "../utils/format.js";

export default function People() {
  const fetcher = useCallback(() => listPeople({ page_size: 200 }), []);
  const { data, loading, refetch } = useFetch(fetcher, []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "",
    avatar_file: null,
    avatar_url: null,
    avatar_clear: false,
  });
  const [saving, setSaving] = useState(false);

  const items = data?.results ?? data ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm({ name: "", avatar_file: null, avatar_url: null, avatar_clear: false });
    setOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name || "",
      avatar_file: null,
      avatar_url: p.avatar || null,
      avatar_clear: false,
    });
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const payload = { name: form.name.trim() };
        if (form.avatar_file) payload.avatar = form.avatar_file;
        else if (form.avatar_clear) payload.avatar = null;
        await updatePerson(editing.id, payload);
        toast.success("Person updated");
      } else {
        const payload = { name: form.name.trim() };
        if (form.avatar_file) payload.avatar = form.avatar_file;
        await createPerson(payload);
        toast.success("Person added");
      }
      setOpen(false);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try {
      await deletePerson(p.id);
      toast.success("Person deleted");
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">People</h2>
          <p className="text-sm text-slate-500">
            Friends and contacts you split bills with.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="btn-icon-primary"
          aria-label="Add person"
          title="Add person"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {loading ? (
        <div className="card py-12">
          <Spinner />
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No people yet"
            description="Add the people you share expenses with — Title-Case is auto-applied."
            action={
              <button onClick={openCreate} className="btn-primary">
                <Plus className="h-4 w-4" /> Add person
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <div
              key={p.id}
              className="card flex items-center justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                <AvatarThumb name={p.name} avatar={p.avatar} />
                <div className="min-w-0">
                  <Link
                    to={`/people/${p.id}/report`}
                    className="truncate text-sm font-semibold text-slate-900 hover:text-brand-700"
                    title="Open report"
                  >
                    {p.name}
                  </Link>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => openEdit(p)}
                  className="btn-ghost px-2 py-1.5"
                  title="Edit"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => remove(p)}
                  className="btn-ghost px-2 py-1.5 text-rose-600 hover:bg-rose-50"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit person" : "New person"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button form="person-form" type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save" : "Create"}
            </button>
          </>
        }
      >
        <form id="person-form" onSubmit={submit} className="space-y-4">
          <AvatarField
            file={form.avatar_file}
            url={form.avatar_url}
            cleared={form.avatar_clear}
            onPick={(file) =>
              setForm({ ...form, avatar_file: file, avatar_clear: false })
            }
            onRemove={() =>
              setForm({
                ...form,
                avatar_file: null,
                avatar_url: null,
                avatar_clear: !!form.avatar_url,
              })
            }
          />
          <div>
            <label className="label">Name</label>
            <input
              className="input"
              required
              autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Alice"
            />
            <p className="mt-1 text-xs text-slate-500">
              Saved Title-Cased (e.g. "alice" → "Alice").
            </p>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function AvatarThumb({ name, avatar }) {
  const src = resolveMediaUrl(avatar);
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className="h-10 w-10 rounded-full border border-slate-200 bg-white object-cover"
      />
    );
  }
  return (
    <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-brand-700">
      <User className="h-5 w-5" />
    </div>
  );
}

function AvatarField({ file, url, cleared, onPick, onRemove }) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const obj = URL.createObjectURL(file);
    setPreviewUrl(obj);
    return () => URL.revokeObjectURL(obj);
  }, [file]);

  const showSrc = previewUrl ?? (cleared ? null : resolveMediaUrl(url));

  return (
    <div>
      <label className="label">Avatar</label>
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-full border border-slate-200 bg-white">
          {showSrc ? (
            <img src={showSrc} alt="Avatar preview" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5 text-slate-300" />
          )}
        </div>
        <div className="flex flex-col gap-1.5 sm:flex-row">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="btn-secondary text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            {showSrc ? "Replace" : "Upload"}
          </button>
          {showSrc && (
            <button
              type="button"
              onClick={onRemove}
              className="btn-ghost text-xs text-rose-600 hover:bg-rose-50"
            >
              <X className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
