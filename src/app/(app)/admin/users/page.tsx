"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AttributeView, UserView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Dialog } from "@/components/dialog";
import { Pager } from "@/components/pager";
import { PasswordInput } from "@/components/form-field";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserView[] | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    email: "",
    username: "",
    password: "",
    passwordConfirm: "",
  });

  const [attrUser, setAttrUser] = useState<UserView | null>(null);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listUsers({
          page,
          limit: 15,
          status,
          search: debounced || undefined,
        });
        if (!cancelled) {
          setUsers(data.page);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load users.",
          );
          setUsers([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, debounced, status]);

  async function reload() {
    const data = await api.admin.listUsers({
      page,
      limit: 15,
      status,
      search: debounced || undefined,
    });
    setUsers(data.page);
    setTotalPages(data.pagination.totalPages);
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (createForm.password !== createForm.passwordConfirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api.admin.createUser(createForm);
      toast.success("User created.");
      setCreateOpen(false);
      setCreateForm({ email: "", username: "", password: "", passwordConfirm: "" });
      await reload();
    } catch (err) {
      setErrors(reportApiError(err, "Create failed."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(user: UserView) {
    setBusy(true);
    try {
      await api.admin.deleteUser(user.id);
      toast.success(`Deleted ${user.username}.`);
      await reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  async function restore(user: UserView) {
    setBusy(true);
    try {
      await api.admin.restoreUser(user.id, {});
      toast.success(`Restored ${user.username}.`);
      await reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Restore failed.");
    } finally {
      setBusy(false);
    }
  }

  async function openAttributes(user: UserView) {
    setAttrUser(user);
    if (attributes.length === 0) {
      try {
        const catalog = await api.admin.listAttributes();
        setAttributes(catalog.attributes);
      } catch (err) {
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Could not load attributes.",
        );
      }
    }
  }

  async function toggleAttribute(key: string, grant: boolean) {
    if (!attrUser) {
      return;
    }
    try {
      if (grant) {
        await api.admin.grantUserAttribute(attrUser.id, key);
      } else {
        await api.admin.revokeUserAttribute(attrUser.id, key);
      }
      toast.success(grant ? `Granted ${key}.` : `Revoked ${key}.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    }
  }

  return (
    <div>
      <AdminNav />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          Users
        </h1>
        <button
          className={btn("primary")}
          onClick={() => {
            setErrors({});
            setCreateOpen(true);
          }}
        >
          Create user
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Search email/username…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={`${inputCls} w-auto`}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="active">Active</option>
          <option value="deleted">Deleted</option>
          <option value="all">All</option>
        </select>
      </div>

      {users === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : (
        <ul className="mt-8 space-y-3">
          {users.map((user) => (
            <li
              key={user.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-3 p-5`}
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  {user.username}
                  {user.isSuperuser ? (
                    <span className={chipCls}>superuser</span>
                  ) : null}
                  <span
                    className={`${chipCls} ${
                      user.emailVerified
                        ? "text-[var(--accent)] border-[var(--accent)]/40"
                        : "text-amber-500 border-amber-500/40"
                    }`}
                  >
                    {user.emailVerified ? "verified" : "unverified"}
                  </span>
                  {user.deletedAt ? (
                    <span className={`${chipCls} text-red-500`}>deleted</span>
                  ) : null}
                </p>
                <p className="mt-1 truncate text-xs text-[var(--muted)]">
                  {user.email} · joined{" "}
                  {new Date(user.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  className={btn("secondary", "px-3 py-1.5")}
                  onClick={() => void openAttributes(user)}
                >
                  Attributes
                </button>
                {user.deletedAt ? (
                  <button
                    className={btn("secondary", "px-3 py-1.5")}
                    disabled={busy}
                    onClick={() => void restore(user)}
                  >
                    Restore
                  </button>
                ) : (
                  <button
                    className={btn("ghost", "px-3 py-1.5 text-red-500")}
                    disabled={busy}
                    onClick={() => void remove(user)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      <Dialog
        open={createOpen}
        title="Create user"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={create} className="space-y-4">
          <Field label="Email" error={errors.email}>
            <input
              className={inputCls}
              type="email"
              value={createForm.email}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, email: e.target.value }));
                setErrors((prev) => ({ ...prev, email: "" }));
              }}
              required
            />
          </Field>
          <Field label="Username" error={errors.username}>
            <input
              className={inputCls}
              value={createForm.username}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, username: e.target.value }));
                setErrors((prev) => ({ ...prev, username: "" }));
              }}
              required
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" error={errors.password}>
              <PasswordInput
                id="password"
                error={errors.password}
                value={createForm.password}
                onChange={(e) => {
                  setCreateForm((f) => ({ ...f, password: e.target.value }));
                  setErrors((prev) => ({ ...prev, password: "" }));
                }}
                required
                autoComplete="new-password"
              />
            </Field>
            <Field label="Confirm" error={errors.passwordConfirm}>
              <PasswordInput
                id="passwordConfirm"
                error={errors.passwordConfirm}
                value={createForm.passwordConfirm}
                onChange={(e) => {
                  setCreateForm((f) => ({
                    ...f,
                    passwordConfirm: e.target.value,
                  }));
                  setErrors((prev) => ({ ...prev, passwordConfirm: "" }));
                }}
                required
                autoComplete="new-password"
              />
            </Field>
          </div>
          <button className={btn("primary", "w-full")} disabled={busy}>
            {busy ? "Creating…" : "Create"}
          </button>
        </form>
      </Dialog>

      <Dialog
        open={attrUser !== null}
        title={`Capabilities — ${attrUser?.username ?? ""}`}
        onClose={() => setAttrUser(null)}
      >
        <p className="mb-3 text-xs text-[var(--muted)]">
          The server does not echo a user&rsquo;s current grants — use Grant or
          Revoke directly (both are idempotent). Changes apply on the
          user&rsquo;s next request.
        </p>
        {attributes.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Loading catalog…</p>
        ) : (
          <ul className="max-h-80 space-y-2 overflow-auto">
            {attributes.map((attribute) => (
              <li
                key={attribute.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold">{attribute.key}</p>
                  <p className="truncate text-xs text-[var(--muted)]">
                    {attribute.description}
                  </p>
                </div>
                <span className="flex gap-2 text-xs">
                  <button
                    className={btn("secondary", "px-3 py-1")}
                    onClick={() => void toggleAttribute(attribute.key, true)}
                  >
                    Grant
                  </button>
                  <button
                    className={btn("ghost", "px-3 py-1 text-red-500")}
                    onClick={() => void toggleAttribute(attribute.key, false)}
                  >
                    Revoke
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </div>
  );
}
