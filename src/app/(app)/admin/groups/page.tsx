"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AttributeView, GroupDetail, GroupView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Dialog } from "@/components/dialog";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<GroupView[] | null>(null);
  const [detail, setDetail] = useState<GroupDetail | null>(null);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", description: "" });
  const [memberId, setMemberId] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const data = await api.admin.listGroups();
      setGroups(data.groups);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not load groups.",
      );
      setGroups([]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [groupsData, attrData] = await Promise.all([
          api.admin.listGroups(),
          api.admin.listAttributes(),
        ]);
        if (!cancelled) {
          setGroups(groupsData.groups);
          setAttributes(attrData.attributes);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load groups.",
          );
          setGroups([]);
          setAttributes([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function openDetail(id: string) {
    try {
      setDetail(await api.admin.getGroup(id));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Load failed.");
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await api.admin.createGroup({
        name: createForm.name,
        description: createForm.description || null,
      });
      toast.success("Group created.");
      setCreateOpen(false);
      setCreateForm({ name: "", description: "" });
      await load();
    } catch (err) {
      setErrors(reportApiError(err, "Create failed."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(group: GroupView) {
    setBusy(true);
    try {
      await api.admin.deleteGroup(group.id);
      toast.success("Group deleted.");
      if (detail?.id === group.id) {
        setDetail(null);
      }
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  async function attachAttr(key: string) {
    if (!detail) {
      return;
    }
    try {
      const data = await api.admin.attachGroupAttribute(detail.id, key);
      setDetail({ ...detail, attributes: data.attributes });
      toast.success(`Attached ${key}.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    }
  }

  async function detachAttr(key: string) {
    if (!detail) {
      return;
    }
    try {
      const data = await api.admin.detachGroupAttribute(detail.id, key);
      setDetail({ ...detail, attributes: data.attributes });
      toast.success(`Detached ${key}.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    }
  }

  async function addMember(event: React.FormEvent) {
    event.preventDefault();
    if (!detail || !memberId.trim()) {
      return;
    }
    try {
      await api.admin.addGroupMember(detail.id, memberId.trim());
      toast.success("Member added.");
      setMemberId("");
      await openDetail(detail.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    }
  }

  async function removeMember(userId: string) {
    if (!detail) {
      return;
    }
    try {
      await api.admin.removeGroupMember(detail.id, userId);
      setDetail({
        ...detail,
        members: detail.members.filter((m) => m !== userId),
      });
      toast.success("Member removed.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    }
  }

  return (
    <div>
      <AdminNav />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          Groups
        </h1>
        <button
          className={btn("primary")}
          onClick={() => {
            setErrors({});
            setCreateOpen(true);
          }}
        >
          Create group
        </button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {groups === null ? (
          <div className={`${cardCls} h-64 animate-pulse opacity-60`} />
        ) : groups.length === 0 ? (
          <div className={`${cardCls} px-8 py-12 text-center text-sm text-[var(--muted)]`}>
            No groups yet.
          </div>
        ) : (
          <ul className="space-y-3">
            {groups.map((group) => (
              <li
                key={group.id}
                className={`${cardCls} flex flex-wrap items-center justify-between gap-3 p-5`}
              >
                <div className="min-w-0">
                  <button
                    className="text-left font-[family-name:var(--font-display)] font-bold hover:text-[var(--accent)]"
                    onClick={() => void openDetail(group.id)}
                  >
                    {group.name}
                  </button>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {group.description ?? "—"}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-1">
                    {group.attributes.map((key) => (
                      <span key={key} className={chipCls}>
                        {key}
                      </span>
                    ))}
                  </p>
                </div>
                <button
                  className={btn("ghost", "px-3 py-1.5 text-xs text-red-500")}
                  disabled={busy}
                  onClick={() => void remove(group)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}

        {detail ? (
          <div className={`${cardCls} h-fit p-6`}>
            <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
              {detail.name}
            </h2>

            <h3 className="mt-5 text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">
              Attributes
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {detail.attributes.map((key) => (
                <button
                  key={key}
                  className={`${chipCls} hover:text-red-500`}
                  title="Detach"
                  onClick={() => void detachAttr(key)}
                >
                  {key} ×
                </button>
              ))}
              {detail.attributes.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">None attached.</p>
              ) : null}
            </div>
            <select
              className={`${inputCls} mt-3`}
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  void attachAttr(e.target.value);
                }
              }}
            >
              <option value="">Attach an attribute…</option>
              {attributes
                .filter((a) => !detail.attributes.includes(a.key))
                .map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.key}
                  </option>
                ))}
            </select>

            <h3 className="mt-6 text-xs font-bold tracking-[0.2em] text-[var(--muted)] uppercase">
              Members ({detail.members.length})
            </h3>
            <ul className="mt-2 max-h-48 space-y-1.5 overflow-auto">
              {detail.members.map((userId) => (
                <li
                  key={userId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-3 py-2 text-xs"
                >
                  <span className="truncate font-mono">{userId}</span>
                  <button
                    className="font-bold text-red-500 hover:underline"
                    onClick={() => void removeMember(userId)}
                  >
                    remove
                  </button>
                </li>
              ))}
              {detail.members.length === 0 ? (
                <li className="text-sm text-[var(--muted)]">No members.</li>
              ) : null}
            </ul>
            <form onSubmit={addMember} className="mt-3 flex gap-2">
              <input
                className={inputCls}
                placeholder="User id to add…"
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
              />
              <button className={btn("secondary", "px-4")}>Add</button>
            </form>
          </div>
        ) : (
          <div className={`${cardCls} p-6 text-sm text-[var(--muted)]`}>
            Pick a group on the left to manage its attributes and members.
          </div>
        )}
      </div>

      <Dialog
        open={createOpen}
        title="Create group"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={create} className="space-y-4">
          <Field label="Name" error={errors.name}>
            <input
              className={inputCls}
              value={createForm.name}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, name: e.target.value }));
                setErrors((prev) => ({ ...prev, name: "" }));
              }}
              required
            />
          </Field>
          <Field label="Description" error={errors.description}>
            <input
              className={inputCls}
              value={createForm.description}
              onChange={(e) => {
                setCreateForm((f) => ({ ...f, description: e.target.value }));
                setErrors((prev) => ({ ...prev, description: "" }));
              }}
            />
          </Field>
          <button className={btn("primary", "w-full")} disabled={busy}>
            {busy ? "Creating…" : "Create"}
          </button>
        </form>
      </Dialog>
    </div>
  );
}
