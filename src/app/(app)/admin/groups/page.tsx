"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AttributeView, GroupView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Dialog } from "@/components/dialog";
import { MultiSelect } from "@/components/multi-select";
import { btn, cardCls, chipCls, inputCls, Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<GroupView[] | null>(null);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [attributeKeys, setAttributeKeys] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", description: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [groupData, attributeData] = await Promise.all([
          api.admin.listGroups({
            search: debounced || undefined,
            attributeKeys,
          }),
          api.admin.listAttributes(),
        ]);
        if (!cancelled) {
          setGroups(groupData.groups);
          setAttributes(attributeData.attributes);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load groups.",
          );
          setGroups([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debounced, attributeKeys]);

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
      const data = await api.admin.listGroups({
        search: debounced || undefined,
        attributeKeys,
      });
      setGroups(data.groups);
    } catch (err) {
      setErrors(reportApiError(err, "Create failed."));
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
            Groups
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Groups hold attributes. Open a group to manage its attributes; add
            users to groups from the user page.
          </p>
        </div>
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

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Group name or description…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <MultiSelect
          label="Attributes"
          options={attributes.map((attribute) => ({
            value: attribute.key,
            label: attribute.key,
            hint: attribute.description,
          }))}
          selected={attributeKeys}
          onChange={setAttributeKeys}
          placeholder="Any attribute"
          searchPlaceholder="Search attributes…"
        />
        <button
          className={btn("ghost", "px-3 py-2 text-xs")}
          onClick={() => {
            setSearch("");
            setAttributeKeys([]);
          }}
        >
          Reset filters
        </button>
      </div>

      {groups === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : groups.length === 0 ? (
        <div
          className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}
        >
          No groups match these filters.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {groups.map((group) => (
            <li
              key={group.id}
              className={`${cardCls} flex flex-wrap items-start justify-between gap-3 p-5`}
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <Link
                    href={`/admin/groups/${group.id}`}
                    className="hover:text-[var(--accent)]"
                  >
                    {group.name}
                  </Link>
                  <span className={chipCls}>
                    {group.memberCount}{" "}
                    {group.memberCount === 1 ? "member" : "members"}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {group.description ?? "—"}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[var(--muted)]">Attributes:</span>
                  {group.attributes.length === 0 ? (
                    <span className="italic text-[var(--muted)]">none</span>
                  ) : (
                    <>
                      {group.attributes.slice(0, 3).map((key) => (
                        <Link
                          key={key}
                          href={`/admin/users?attributeKeys=${encodeURIComponent(key)}`}
                          className={`${chipCls} hover:border-[var(--accent)] hover:text-[var(--accent)]`}
                        >
                          {key}
                        </Link>
                      ))}
                      {group.attributes.length > 3 ? (
                        <span
                          className={chipCls}
                          title={group.attributes.join(", ")}
                        >
                          +{group.attributes.length - 3} more
                        </span>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
              <Link
                href={`/admin/groups/${group.id}`}
                className={btn("secondary", "px-3 py-1.5 text-xs")}
              >
                Manage
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={createOpen}
        title="Create group"
        onClose={() => setCreateOpen(false)}
      >
        <form onSubmit={create} noValidate className="space-y-4">
          <Field label="Name" error={errors.name}>
            <input
              className={inputCls}
              value={createForm.name}
              onChange={(event) => {
                setCreateForm((formValue) => ({
                  ...formValue,
                  name: event.target.value,
                }));
                setErrors((prev) => ({ ...prev, name: "" }));
              }}
              required
            />
          </Field>
          <Field label="Description" error={errors.description}>
            <input
              className={inputCls}
              value={createForm.description}
              onChange={(event) =>
                setCreateForm((formValue) => ({
                  ...formValue,
                  description: event.target.value,
                }))
              }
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
