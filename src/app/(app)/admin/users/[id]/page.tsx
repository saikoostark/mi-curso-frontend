"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AttributeView, GroupView, UserView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  AttributeTransfer,
  TransferTables,
} from "@/components/attribute-transfer";
import { useSession } from "@/lib/auth/session";
import { btn, cardCls, chipCls, inputCls, Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

interface AccountForm {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone: string;
  bio: string;
}

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user: me } = useSession();
  const [confirming, setConfirming] = useState(false);
  const can = (attribute: string) =>
    Boolean(me?.isSuperuser) || Boolean(me?.attributes?.includes(attribute));

  const [user, setUser] = useState<UserView | null>(null);
  const [groups, setGroups] = useState<GroupView[]>([]);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);
  const [form, setForm] = useState<AccountForm | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const loadUser = useCallback(async () => {
    try {
      const data = await api.admin.getUser(id, true);
      setUser(data);
      setForm({
        email: data.email,
        username: data.username,
        firstName: data.firstName ?? "",
        lastName: data.lastName ?? "",
        phone: data.phone ?? "",
        bio: data.bio ?? "",
      });
    } catch (err) {
      setNotFound(true);
      toast.error(err instanceof ApiError ? err.message : "Could not load user.");
    }
  }, [id]);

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
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load the catalogs.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    (async () => {
      await loadUser();
    })();
  }, [loadUser]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!form) {
      return;
    }
    setBusy(true);
    try {
      const updated = await api.admin.updateUser(id, {
        email: form.email,
        username: form.username,
        firstName: form.firstName.trim() || null,
        lastName: form.lastName.trim() || null,
        phone: form.phone.trim() || null,
        bio: form.bio.trim() || null,
      });
      setUser(updated);
      toast.success("Account saved.");
      setErrors({});
    } catch (err) {
      setErrors(reportApiError(err, "Save failed."));
    } finally {
      setBusy(false);
    }
  }

  async function grant(key: string) {
    setBusy(true);
    try {
      await api.admin.grantUserAttribute(id, key);
      toast.success(`Granted ${key}.`);
      await loadUser();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Grant failed.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(key: string) {
    setBusy(true);
    try {
      await api.admin.revokeUserAttribute(id, key);
      toast.success(`Revoked ${key}.`);
      await loadUser();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Revoke failed.");
    } finally {
      setBusy(false);
    }
  }

  async function addGroup(groupId: string) {
    setBusy(true);
    try {
      await api.admin.addGroupMember(groupId, id);
      toast.success("Group granted.");
      await loadUser();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Add failed.");
    } finally {
      setBusy(false);
    }
  }

  async function removeGroup(groupId: string) {
    setBusy(true);
    try {
      await api.admin.removeGroupMember(groupId, id);
      toast.success("Group revoked.");
      await loadUser();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Revoke failed.");
    } finally {
      setBusy(false);
    }
  }

  async function setSuperuser(next: boolean) {
    setBusy(true);
    try {
      await api.admin.setUserSuperuser(id, next);
      toast.success(next ? "Superuser granted." : "Superuser revoked.");
      await loadUser();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not change the flag.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function setStaff(next: boolean) {
    setBusy(true);
    try {
      await api.admin.setUserStaff(id, next);
      toast.success(next ? "Staff access granted." : "Staff access revoked.");
      await loadUser();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not change the flag.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!user) {
      return;
    }
    setBusy(true);
    try {
      await api.admin.deleteUser(id);
      toast.success(`Deleted ${user.username}.`);
      setConfirming(false);
      await loadUser();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    setBusy(true);
    try {
      await api.admin.restoreUser(id, {});
      toast.success("User restored.");
      await loadUser();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Restore failed.");
    } finally {
      setBusy(false);
    }
  }

  if (notFound) {
    return (
      <div>
        <AdminNav />
        <div className={`${cardCls} px-8 py-12 text-center text-sm`}>
          <p className="font-bold">User not found.</p>
          <Link
            href="/admin/users"
            className="mt-3 inline-block text-[var(--accent)] hover:underline"
          >
            Back to users
          </Link>
        </div>
      </div>
    );
  }

  const effective = user?.attributes ?? [];
  const direct = new Set(user?.directAttributes ?? []);
  const inherited = effective.filter((key) => !direct.has(key));

  return (
    <div>
      <AdminNav />
      <p className="mb-2 text-xs">
        <Link
          href="/admin/users"
          className="text-[var(--muted)] hover:text-[var(--accent)]"
        >
          ← All users
        </Link>
      </p>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            {user?.username ?? "Loading…"}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
            {user?.email}
            {user?.isSuperuser ? (
              <span className={chipCls}>superuser</span>
            ) : null}
            {user?.isStaff ? <span className={chipCls}>staff</span> : null}
            {user?.emailVerified ? (
              <span className={`${chipCls} border-[var(--accent)]/40`}>
                verified
              </span>
            ) : null}
            {user?.deletedAt ? (
              <span className={`${chipCls} text-red-500`}>deleted</span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {me?.isSuperuser && user && !user.deletedAt ? (
            user.isSuperuser ? (
              <button
                className={btn("secondary")}
                disabled={busy}
                onClick={() => void setSuperuser(false)}
              >
                Revoke superuser
              </button>
            ) : (
              <button
                className={btn("secondary")}
                disabled={busy}
                onClick={() => void setSuperuser(true)}
              >
                Grant superuser
              </button>
            )
          ) : null}
          {me?.isSuperuser && user && !user.deletedAt ? (
            user.isStaff ? (
              <button
                className={btn("secondary")}
                disabled={busy}
                onClick={() => void setStaff(false)}
              >
                Revoke staff
              </button>
            ) : (
              <button
                className={btn("secondary")}
                disabled={busy}
                onClick={() => void setStaff(true)}
              >
                Grant staff
              </button>
            )
          ) : null}
          {can("users:delete") && user?.deletedAt ? (
            <button
              className={btn("secondary")}
              disabled={busy}
              onClick={() => void restore()}
            >
              Restore account
            </button>
          ) : null}
          {can("users:delete") && !user?.deletedAt ? (
            <button
              className={btn("danger")}
              disabled={busy}
              onClick={() => setConfirming(true)}
            >
              Delete account
            </button>
          ) : null}
        </div>
      </div>

      {form ? (
        <form onSubmit={save} className={`${cardCls} mt-6 space-y-4 p-6`}>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
            Account data
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" error={errors.email}>
              <input
                className={inputCls}
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </Field>
            <Field label="Username" error={errors.username}>
              <input
                className={inputCls}
                value={form.username}
                onChange={(event) =>
                  setForm({ ...form, username: event.target.value })
                }
              />
            </Field>
            <Field label="First name" error={errors.firstName}>
              <input
                className={inputCls}
                value={form.firstName}
                onChange={(event) =>
                  setForm({ ...form, firstName: event.target.value })
                }
              />
            </Field>
            <Field label="Last name" error={errors.lastName}>
              <input
                className={inputCls}
                value={form.lastName}
                onChange={(event) =>
                  setForm({ ...form, lastName: event.target.value })
                }
              />
            </Field>
            <Field label="Phone" error={errors.phone}>
              <input
                className={inputCls}
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
              />
            </Field>
            <Field label="Bio" error={errors.bio}>
              <textarea
                className={inputCls}
                rows={2}
                value={form.bio}
                onChange={(event) =>
                  setForm({ ...form, bio: event.target.value })
                }
              />
            </Field>
          </div>
          <button className={btn("primary")} disabled={busy}>
            {busy ? "Saving…" : "Save account"}
          </button>
        </form>
      ) : (
        <div className={`${cardCls} mt-6 h-40 animate-pulse opacity-60`} />
      )}

      {can("users:assign_attributes") ? (
      <section className="mt-8">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
          Attributes
        </h2>
        <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
          Move a row between the tables to grant or revoke it. Rows marked “via
          group” come from a group membership.
        </p>
        <AttributeTransfer
          attributes={attributes}
          granted={effective}
          inherited={inherited}
          onGrant={(key) => void grant(key)}
          onRevoke={(key) => void revoke(key)}
          busy={busy}
        />
      </section>
      ) : null}

      {can("groups:manage_members") ? (
      <section className="mt-8">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
          Groups
        </h2>
        <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
          Add or remove groups here; each group brings its attributes with it.
        </p>
        <TransferTables
          items={groups.map((group) => ({
            key: group.id,
            title: group.name,
            subtitle: `${group.attributes.length} attributes · ${group.memberCount} member(s)`,
          }))}
          granted={(user?.groups ?? []).map((group) => group.id)}
          onGrant={(groupId) => void addGroup(groupId)}
          onRevoke={(groupId) => void removeGroup(groupId)}
          busy={busy}
          labels={{
            availableTitle: "Available groups",
            grantedTitle: "Granted groups",
            searchAvailable: "Search groups…",
            searchGranted: "Search granted groups…",
            emptyAvailable: "No other groups to add.",
            emptyGranted: "No groups granted yet.",
          }}
        />
      </section>
      ) : null}

      <ConfirmDialog
        open={confirming}
        title="Delete this account?"
        description={
          user ? (
            <>
              <strong>{user.username}</strong> ({user.email}) will be
              soft-deleted and signed out everywhere. The account can be
              restored later from the deleted filter.
            </>
          ) : null
        }
        busy={busy}
        onConfirm={() => void remove()}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}
