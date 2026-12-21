"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AttributeView, GroupView, UserView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Dialog } from "@/components/dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MultiSelect } from "@/components/multi-select";
import { Pager } from "@/components/pager";
import { PasswordInput } from "@/components/form-field";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { useSession } from "@/lib/auth/session";

/** Filters that the list request sends as query parameters. */
interface Filters {
  search: string;
  status: string;
  emailVerified: string;
  isSuperuser: string;
  joinedFrom: string;
  joinedTo: string;
  groupIds: string[];
  attributeKeys: string[];
}

const EMPTY_FILTERS: Filters = {
  search: "",
  status: "active",
  emailVerified: "",
  isSuperuser: "",
  joinedFrom: "",
  joinedTo: "",
  groupIds: [],
  attributeKeys: [],
};

/** Turns a `yyyy-mm-dd` input value into an ISO timestamp. */
function dayStart(value: string): string | undefined {
  return value ? `${value}T00:00:00.000Z` : undefined;
}

function dayEnd(value: string): string | undefined {
  return value ? `${value}T23:59:59.999Z` : undefined;
}

export default function AdminUsersPage() {
  const { user: me } = useSession();
  const can = (attribute: string) =>
    Boolean(me?.isSuperuser) || Boolean(me?.attributes?.includes(attribute));

  const [users, setUsers] = useState<UserView[] | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<UserView | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  const [groups, setGroups] = useState<GroupView[]>([]);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    email: "",
    username: "",
    password: "",
    passwordConfirm: "",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [filters.search]);

  // Deep links from the group pages pre-select the matching filters. Applied
  // after the first paint so the server and client markup stay identical.
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const attributeKeys = (params.get("attributeKeys") ?? "")
        .split(",")
        .filter(Boolean);
      const groupIds = (params.get("groupIds") ?? "")
        .split(",")
        .filter(Boolean);
      const search = params.get("search") ?? "";

      if (attributeKeys.length > 0 || groupIds.length > 0 || search) {
        setFilters((current) => ({
          ...current,
          attributeKeys,
          groupIds,
          search,
        }));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [groupData, attributeData] = await Promise.all([
          api.admin.listGroups(),
          api.admin.listAttributes(),
        ]);
        if (!cancelled) {
          setGroups(groupData.groups);
          setAttributes(attributeData.attributes);
        }
      } catch {
        // Filters stay empty; the list itself still works.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listUsers({
          page,
          limit: 15,
          status: filters.status,
          search: debouncedSearch || undefined,
          emailVerified:
            filters.emailVerified === ""
              ? undefined
              : filters.emailVerified === "true",
          isSuperuser:
            filters.isSuperuser === ""
              ? undefined
              : filters.isSuperuser === "true",
          joinedFrom: dayStart(filters.joinedFrom),
          joinedTo: dayEnd(filters.joinedTo),
          groupIds: filters.groupIds,
          attributeKeys: filters.attributeKeys,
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
  }, [
    page,
    debouncedSearch,
    filters.status,
    filters.emailVerified,
    filters.isSuperuser,
    filters.joinedFrom,
    filters.joinedTo,
    filters.groupIds,
    filters.attributeKeys,
  ]);

  async function reload() {
    const data = await api.admin.listUsers({
      page,
      limit: 15,
      status: filters.status,
      search: debouncedSearch || undefined,
      groupIds: filters.groupIds,
      attributeKeys: filters.attributeKeys,
      joinedFrom: dayStart(filters.joinedFrom),
      joinedTo: dayEnd(filters.joinedTo),
    });
    setUsers(data.page);
    setTotalPages(data.pagination.totalPages);
  }

  function patch(patchValue: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...patchValue }));
    setPage(1);
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (createForm.password !== createForm.passwordConfirm) {
      setErrors({ passwordConfirm: "Passwords do not match." });
      return;
    }
    setBusy(true);
    try {
      await api.admin.createUser(createForm);
      toast.success("User created.");
      setCreateOpen(false);
      setCreateForm({
        email: "",
        username: "",
        password: "",
        passwordConfirm: "",
      });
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
      setConfirming(null);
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

  return (
    <div>
      <AdminNav />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Users
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Search, filter and open a user to edit the account, attributes and
            groups.
          </p>
        </div>
        {can("users:create") ? (
          <button
            className={btn("primary")}
            onClick={() => {
              setErrors({});
              setCreateOpen(true);
            }}
          >
            Create user
          </button>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Email, username or name…"
          value={filters.search}
          onChange={(event) => setFilters((f) => ({ ...f, search: event.target.value }))}
        />
        <select
          className={`${inputCls} w-auto`}
          value={filters.status}
          onChange={(event) => patch({ status: event.target.value })}
        >
          <option value="active">Active</option>
          <option value="deleted">Deleted</option>
          <option value="all">All</option>
        </select>
        <select
          className={`${inputCls} w-auto`}
          value={filters.emailVerified}
          onChange={(event) => patch({ emailVerified: event.target.value })}
        >
          <option value="">Any verification</option>
          <option value="true">Verified</option>
          <option value="false">Unverified</option>
        </select>
        <select
          className={`${inputCls} w-auto`}
          value={filters.isSuperuser}
          onChange={(event) => patch({ isSuperuser: event.target.value })}
        >
          <option value="">Any role</option>
          <option value="true">Superuser</option>
          <option value="false">Not superuser</option>
        </select>
        <MultiSelect
          label="Groups"
          options={groups.map((group) => ({
            value: group.id,
            label: group.name,
            hint: `${group.memberCount}`,
          }))}
          selected={filters.groupIds}
          onChange={(values) => patch({ groupIds: values })}
          placeholder="Any group"
          searchPlaceholder="Search groups…"
        />
        <MultiSelect
          label="Attributes"
          options={attributes.map((attribute) => ({
            value: attribute.key,
            label: attribute.key,
            hint: attribute.description,
          }))}
          selected={filters.attributeKeys}
          onChange={(values) => patch({ attributeKeys: values })}
          placeholder="Any attribute"
          searchPlaceholder="Search attributes…"
        />
        <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
          Joined from
          <input
            type="date"
            className={`${inputCls} w-auto`}
            value={filters.joinedFrom}
            onChange={(event) => patch({ joinedFrom: event.target.value })}
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
          to
          <input
            type="date"
            className={`${inputCls} w-auto`}
            value={filters.joinedTo}
            onChange={(event) => patch({ joinedTo: event.target.value })}
          />
        </label>
        <button
          className={btn("ghost", "px-3 py-2 text-xs")}
          onClick={() => {
            setFilters(EMPTY_FILTERS);
            setPage(1);
          }}
        >
          Reset filters
        </button>
      </div>

      {users === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : users.length === 0 ? (
        <div
          className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}
        >
          No users match these filters.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {users.map((user) => (
            <li key={user.id} className={`${cardCls} p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                    <Link
                      href={`/admin/users/${user.id}`}
                      className="hover:text-[var(--accent)]"
                    >
                      {user.username}
                    </Link>
                    {user.isSuperuser ? (
                      <span className={chipCls}>superuser</span>
                    ) : null}
                    {user.isStaff ? (
                      <span className={chipCls}>staff</span>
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
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <ChipList
                      label="Attributes"
                      values={(user.attributes ?? []).map((key) => ({
                        key,
                        label: key,
                        href: `/admin/users?attributeKeys=${encodeURIComponent(key)}`,
                      }))}
                      empty="no attributes"
                    />
                    <ChipList
                      label="Groups"
                      values={(user.groups ?? []).map((group) => ({
                        key: group.id,
                        label: group.name,
                        href: `/admin/groups/${group.id}`,
                      }))}
                      empty="no groups"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className={btn("secondary", "px-3 py-1.5")}
                  >
                    Manage
                  </Link>
                  {can("users:delete") && user.deletedAt ? (
                    <button
                      className={btn("secondary", "px-3 py-1.5")}
                      disabled={busy}
                      onClick={() => void restore(user)}
                    >
                      Restore
                    </button>
                  ) : null}
                  {can("users:delete") && !user.deletedAt ? (
                    <button
                      className={btn("ghost", "px-3 py-1.5 text-red-500")}
                      disabled={busy}
                      onClick={() => setConfirming(user)}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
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
        <form onSubmit={create} noValidate className="space-y-4">
          <Field label="Email" error={errors.email}>
            <input
              className={inputCls}
              type="email"
              value={createForm.email}
              onChange={(event) => {
                setCreateForm((f) => ({ ...f, email: event.target.value }));
                setErrors((prev) => ({ ...prev, email: "" }));
              }}
              required
            />
          </Field>
          <Field label="Username" error={errors.username}>
            <input
              className={inputCls}
              value={createForm.username}
              onChange={(event) => {
                setCreateForm((f) => ({ ...f, username: event.target.value }));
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
                onChange={(event) => {
                  setCreateForm((f) => ({ ...f, password: event.target.value }));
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
                onChange={(event) => {
                  setCreateForm((f) => ({
                    ...f,
                    passwordConfirm: event.target.value,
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

      <ConfirmDialog
        open={confirming !== null}
        title="Delete this account?"
        description={
          confirming ? (
            <>
              <strong>{confirming.username}</strong> ({confirming.email}) will
              be soft-deleted and signed out everywhere. The account can be
              restored later from the deleted filter.
            </>
          ) : null
        }
        busy={busy}
        onConfirm={() => {
          if (confirming) {
            void remove(confirming);
          }
        }}
        onClose={() => setConfirming(null)}
      />
    </div>
  );
}

/**
 * Renders a labelled row of chips; extra values collapse into a `+N` chip whose
 * `title` lists them all.
 */
function ChipList({
  label,
  values,
  empty,
}: {
  label: string;
  values: { key: string; label: string; href?: string }[];
  empty: string;
}) {
  if (values.length === 0) {
    return (
      <span className="text-xs text-[var(--muted)]">
        {label}: <span className="italic">{empty}</span>
      </span>
    );
  }

  const shown = values.slice(0, 3);
  const hidden = values.slice(3);
  const title = values.map((value) => value.label).join(", ");

  return (
    <span className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-[var(--muted)]">{label}:</span>
      {shown.map((value) =>
        value.href ? (
          <Link
            key={value.key}
            href={value.href}
            className={`${chipCls} hover:border-[var(--accent)] hover:text-[var(--accent)]`}
            title={value.label}
          >
            {value.label}
          </Link>
        ) : (
          <span key={value.key} className={chipCls} title={value.label}>
            {value.label}
          </span>
        ),
      )}
      {hidden.length > 0 ? (
        <span className={chipCls} title={title}>
          +{hidden.length} more
        </span>
      ) : null}
    </span>
  );
}
