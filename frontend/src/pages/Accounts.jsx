import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";

import useFetch from "../hooks/useFetch.js";
import {
  createAccount,
  deleteAccount,
  listAccounts,
  updateAccount,
} from "../api/accounts.js";
import { resolveMediaUrl } from "../api/client.js";
import EmptyState from "../components/EmptyState.jsx";
import Modal from "../components/Modal.jsx";
import Spinner from "../components/Spinner.jsx";
import { accountTypeLabel, apiErrorMessage, formatMoney } from "../utils/format.js";

const EMPTY = {
  name: "",
  account_type: "bank",
  credit_limit: "",
  statement_day: "",
  due_days: 20,
  is_default: false,
  is_mine: false,
  logo_file: null,    // newly picked File (if any)
  logo_url: null,     // current URL on the server (for editing)
  logo_clear: false,  // true → instruct backend to clear the existing logo
};

export default function Accounts() {
  const fetcher = useCallback(() => listAccounts({ page_size: 200 }), []);
  const { data, loading, refetch } = useFetch(fetcher, []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const items = data?.results ?? data ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      name: a.name || "",
      account_type: a.account_type || "bank",
      credit_limit: a.credit_limit ?? "",
      statement_day: a.statement_day ?? "",
      due_days: a.due_days ?? 20,
      is_default: !!a.is_default,
      is_mine: !!a.is_mine,
      logo_file: null,
      logo_url: a.logo || null,
      logo_clear: false,
    });
    setOpen(true);
  };

  const handle = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        account_type: form.account_type,
        credit_limit:
          form.account_type === "credit_card" && form.credit_limit !== ""
            ? String(form.credit_limit)
            : null,
        statement_day:
          form.account_type === "credit_card" && form.statement_day !== ""
            ? Number(form.statement_day)
            : null,
        due_days: form.due_days === "" ? 20 : Number(form.due_days),
        is_default: !!form.is_default,
        is_mine: !!form.is_mine,
      };
      // Logo handling: only attach a logo key when something actually changed,
      // so existing servers without the column aren't disturbed on edits.
      if (form.logo_file) {
        payload.logo = form.logo_file;
      } else if (form.logo_clear) {
        payload.logo = null;
      }

      if (editing) {
        await updateAccount(editing.id, payload);
        toast.success("Account updated");
      } else {
        await createAccount(payload);
        toast.success("Account created");
      }
      setOpen(false);
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (a) => {
    if (!confirm(`Delete "${a.name}"? This cannot be undone.`)) return;
    try {
      await deleteAccount(a.id);
      toast.success("Account deleted");
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const toggleDefault = async (a) => {
    try {
      await updateAccount(a.id, { is_default: !a.is_default });
      toast.success(!a.is_default ? "Set as default account" : "Default removed");
      refetch();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Accounts</h2>
          <p className="text-sm text-slate-500">
            Banks, wallets, and credit cards.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="btn-icon-primary"
          aria-label="New account"
          title="New account"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      <div className="card overflow-hidden p-0">
        {loading ? (
          <div className="py-16">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No accounts yet"
            description="Add your first bank, wallet, or credit card to get started."
            action={
              <button onClick={openCreate} className="btn-primary">
                <Plus className="h-4 w-4" /> Add account
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/60 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Account</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Credit limit</th>
                  <th className="px-5 py-3 font-semibold">Stmt day</th>
                  <th className="px-5 py-3 font-semibold">Due days</th>
                  <th className="px-5 py-3 font-semibold">Default</th>
                  <th className="px-5 py-3 font-semibold">Mine</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <LogoThumb url={a.logo} alt={a.name} />
                        <Link
                          to={`/accounts/${a.id}/report`}
                          className="font-medium text-slate-900 hover:text-brand-700"
                          title="Open report"
                        >
                          {a.name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="badge bg-slate-100 text-slate-700">
                        {accountTypeLabel(a.account_type)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {a.credit_limit ? formatMoney(a.credit_limit) : "—"}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {a.statement_day ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{a.due_days ?? "—"}</td>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!a.is_default}
                        onClick={() => toggleDefault(a)}
                        className={`relative h-6 w-11 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 ${
                          a.is_default ? "bg-brand-600" : "bg-slate-300"
                        }`}
                        title={a.is_default ? "Unset default" : "Set as default"}
                      >
                        <span
                          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                            a.is_default ? "translate-x-5" : ""
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {a.is_mine ? "Yes" : "No"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(a)}
                          className="btn-ghost px-2 py-1.5"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => remove(a)}
                          className="btn-ghost px-2 py-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit account" : "New account"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button form="account-form" type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create"}
            </button>
          </>
        }
      >
        <form id="account-form" onSubmit={submit} className="space-y-4">
          <LogoField
            file={form.logo_file}
            url={form.logo_url}
            cleared={form.logo_clear}
            onPick={(file) =>
              setForm({ ...form, logo_file: file, logo_clear: false })
            }
            onRemove={() =>
              setForm({
                ...form,
                logo_file: null,
                logo_url: null,
                logo_clear: !!form.logo_url,
              })
            }
          />

          <div>
            <label className="label">Name</label>
            <input className="input" required value={form.name} onChange={handle("name")} />
          </div>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.account_type} onChange={handle("account_type")}>
              <option value="bank">Bank</option>
              <option value="wallet">Wallet</option>
              <option value="credit_card">Credit Card</option>
            </select>
          </div>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={!!form.is_default}
              onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
            />
            <span>
              <span className="font-medium">Set as default account</span>
              <span className="block text-xs text-slate-500">
                Default account appears first in account lists.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={!!form.is_mine}
              onChange={(e) => setForm({ ...form, is_mine: e.target.checked })}
            />
            <span>
              <span className="font-medium">This is my account</span>
              <span className="block text-xs text-slate-500">
                Marks account ownership for reporting and filtering.
              </span>
            </span>
          </label>
          {form.account_type === "credit_card" && (
            <>
              <div>
                <label className="label">Credit limit</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={form.credit_limit}
                  onChange={handle("credit_limit")}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Statement day (1–31)</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    className="input"
                    value={form.statement_day}
                    onChange={handle("statement_day")}
                  />
                </div>
                <div>
                  <label className="label">Due days</label>
                  <input
                    type="number"
                    min="0"
                    className="input"
                    value={form.due_days}
                    onChange={handle("due_days")}
                  />
                </div>
              </div>
            </>
          )}
        </form>
      </Modal>
    </div>
  );
}

/* --------------------------------- helpers --------------------------------- */

function LogoThumb({ url, alt }) {
  const src = resolveMediaUrl(url);
  if (!src) {
    return (
      <div
        className="grid h-[34px] w-[68px] shrink-0 place-items-center rounded-md border border-dashed border-slate-300 bg-slate-50 text-slate-400"
        aria-hidden="true"
      >
        <ImagePlus className="h-3.5 w-3.5" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={68}
      height={34}
      className="h-[34px] w-[68px] shrink-0 rounded-md border border-slate-200 bg-white object-contain"
    />
  );
}

function LogoField({ file, url, cleared, onPick, onRemove }) {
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
      <label className="label">Logo</label>
      <div className="flex items-center gap-3">
        <div className="grid h-[50px] w-[100px] shrink-0 place-items-center overflow-hidden rounded-md border border-slate-200 bg-white">
          {showSrc ? (
            <img
              src={showSrc}
              alt="Logo preview"
              className="h-full w-full object-contain"
            />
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
      <p className="mt-1.5 text-xs text-slate-400">
        Auto-resized to 100×50, padded with white if the aspect doesn't match.
      </p>
    </div>
  );
}
