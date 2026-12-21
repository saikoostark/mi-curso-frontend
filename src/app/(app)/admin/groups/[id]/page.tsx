"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AttributeView, GroupDetail } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { AttributeTransfer } from "@/components/attribute-transfer";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { btn, cardCls, chipCls, inputCls, Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

export default function AdminGroupDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const loadGroup = useCallback(async () => {
    try {
      const data = await api.admin.getGroup(id);
      setGroup(data);
      setName(data.name);
      setDescription(data.description ?? "");
    } catch (err) {
      setNotFound(true);
      toast.error(err instanceof ApiError ? err.message : "Could not load group.");
    }
  }, [id]);

  useEffect(() => {
    (async () => {
      await loadGroup();
    })();
  }, [loadGroup]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listAttributes();
        if (!cancelled) {
          setAttributes(data.attributes);
        }
      } catch {
        // The attribute tables stay empty; rename still works.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.admin.updateGroup(id, {
        name: name.trim(),
        description: description.trim() || null,
      });
      toast.success("Group saved.");
      setErrors({});
      await loadGroup();
    } catch (err) {
      setErrors(reportApiError(err, "Save failed."));
    } finally {
      setBusy(false);
    }
  }

  async function attach(key: string) {
    setBusy(true);
    try {
      const data = await api.admin.attachGroupAttribute(id, key);
      setGroup((current) =>
        current ? { ...current, attributes: data.attributes } : current,
      );
      toast.success(`Attached ${key}.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Attach failed.");
    } finally {
      setBusy(false);
    }
  }

  async function detach(key: string) {
    setBusy(true);
    try {
      const data = await api.admin.detachGroupAttribute(id, key);
      setGroup((current) =>
        current ? { ...current, attributes: data.attributes } : current,
      );
      toast.success(`Detached ${key}.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Detach failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.admin.deleteGroup(id);
      toast.success("Group deleted.");
      router.push("/admin/groups");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
      setBusy(false);
    }
  }

  if (notFound) {
    return (
      <div>
        <AdminNav />
        <div className={`${cardCls} px-8 py-12 text-center text-sm`}>
          <p className="font-bold">Group not found.</p>
          <Link
            href="/admin/groups"
            className="mt-3 inline-block text-[var(--accent)] hover:underline"
          >
            Back to groups
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AdminNav />
      <p className="mb-2 text-xs">
        <Link
          href="/admin/groups"
          className="text-[var(--muted)] hover:text-[var(--accent)]"
        >
          ← All groups
        </Link>
      </p>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            {group?.name ?? "Loading…"}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {group ? `${group.memberCount} member(s)` : ""}
          </p>
        </div>
        <button
          className={btn("danger")}
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          Delete group
        </button>
      </div>

      {group ? (
        <form onSubmit={save} noValidate className={`${cardCls} mt-6 space-y-4 p-6`}>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
            Group data
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={errors.name}>
              <input
                className={inputCls}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </Field>
            <Field label="Description" error={errors.description}>
              <input
                className={inputCls}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>
          </div>
          <button className={btn("primary")} disabled={busy}>
            {busy ? "Saving…" : "Save group"}
          </button>
        </form>
      ) : (
        <div className={`${cardCls} mt-6 h-40 animate-pulse opacity-60`} />
      )}

      <section className="mt-8">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
          Attributes
        </h2>
        <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
          Move a row between the tables to attach or detach it. Every member
          receives the attached attributes.
        </p>
        <AttributeTransfer
          attributes={attributes}
          granted={group?.attributes ?? []}
          onGrant={(key) => void attach(key)}
          onRevoke={(key) => void detach(key)}
          busy={busy}
        />
      </section>

      <section className="mt-8">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
          Members ({group?.members.length ?? 0})
        </h2>
        <p className="mt-1 mb-4 text-sm text-[var(--muted)]">
          Members are read-only here. Add or remove them from the user page.
        </p>
        <ul className="space-y-2">
          {(group?.members ?? []).map((member) => (
            <li
              key={member.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm`}
            >
              <span className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/admin/users/${member.id}`}
                  className="font-bold hover:text-[var(--accent)]"
                >
                  {member.username}
                </Link>
                <span className="text-xs text-[var(--muted)]">
                  {member.email}
                </span>
              </span>
              <Link
                href={`/admin/users/${member.id}`}
                className={`${chipCls} hover:border-[var(--accent)] hover:text-[var(--accent)]`}
              >
                Open user
              </Link>
            </li>
          ))}
          {(group?.members.length ?? 0) === 0 ? (
            <li className={`${cardCls} px-5 py-4 text-sm text-[var(--muted)]`}>
              No members yet.
            </li>
          ) : null}
        </ul>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Delete this group?"
        description={
          <>
            <strong>{group?.name}</strong> and its attribute grants will be
            removed. Members keep their accounts and direct grants.
          </>
        }
        busy={busy}
        onConfirm={() => void remove()}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}
