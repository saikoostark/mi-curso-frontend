"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AdminCatalogView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Dialog } from "@/components/dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { Field } from "@/lib/ui";
import { slugify } from "@/components/course-fields";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

interface Draft {
  id: string | null;
  name: string;
  slug: string;
  description: string;
  parentId: string;
}

const NEW_DRAFT: Draft = { id: null, name: "", slug: "", description: "", parentId: "" };

export default function AdminCatalogsPage() {
  const [catalogs, setCatalogs] = useState<AdminCatalogView[] | null>(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<AdminCatalogView | null>(null);

  function updateDraft(patch: Partial<Draft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current));
    setErrors({});
  }

  async function load() {
    try {
      const data = await api.admin.listCatalogs();
      setCatalogs(data.catalogs);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not load catalogs.",
      );
      setCatalogs([]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listCatalogs();
        if (!cancelled) {
          setCatalogs(data.catalogs);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load catalogs.",
          );
          setCatalogs([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) {
      return;
    }
    setBusy(true);
    try {
      const body = {
        name: draft.name,
        slug: draft.slug || slugify(draft.name),
        description: draft.description || null,
        parentId: draft.parentId || null,
      };
      if (draft.id) {
        await api.admin.updateCatalog(draft.id, body);
        toast.success("Catalog updated.");
      } else {
        await api.admin.createCatalog(body);
        toast.success("Catalog created.");
      }
      setDraft(null);
      setErrors({});
      await load();
    } catch (err) {
      setErrors(reportApiError(err, "Save failed."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(catalog: AdminCatalogView) {
    setBusy(true);
    try {
      await api.admin.deleteCatalog(catalog.id);
      toast.success("Catalog deleted.");
      setConfirming(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  const byId = new Map((catalogs ?? []).map((c) => [c.id, c]));
  const term = search.trim().toLowerCase();
  const visible = (catalogs ?? []).filter((catalog) =>
    term
      ? catalog.name.toLowerCase().includes(term) ||
        catalog.slug.toLowerCase().includes(term) ||
        (catalog.description ?? "").toLowerCase().includes(term)
      : true,
  );

  function depth(catalog: AdminCatalogView): number {
    let d = 0;
    let parent = catalog.parentId ? byId.get(catalog.parentId) : undefined;
    while (parent) {
      d += 1;
      parent = parent.parentId ? byId.get(parent.parentId) : undefined;
    }
    return d;
  }

  return (
    <div>
      <AdminNav />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          Catalogs
        </h1>
        <button
          className={btn("primary")}
          onClick={() => {
            setDraft(NEW_DRAFT);
            setErrors({});
          }}
        >
          Create catalog
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Search name, slug or description…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {catalogs === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : visible.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}>
          {catalogs.length === 0
            ? "The field tree is empty — create a top-level catalog."
            : "No catalogs match this search."}
        </div>
      ) : (
        <ul className="mt-8 space-y-2">
          {visible.map((catalog) => (
            <li
              key={catalog.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-3 px-5 py-4`}
              style={{ marginLeft: `${depth(catalog) * 24}px` }}
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  {catalog.name}
                  <span className={chipCls}>{catalog.slug}</span>
                  {catalog.parentId ? (
                    <span className="text-xs font-normal text-[var(--muted)]">
                      under {byId.get(catalog.parentId)?.name ?? "?"}
                    </span>
                  ) : null}
                </p>
                {catalog.description ? (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {catalog.description}
                  </p>
                ) : null}
              </div>
              <div className="flex gap-2 text-xs">
                <button
                  className={btn("secondary", "px-3 py-1.5")}
                  onClick={() => {
                    setErrors({});
                    setDraft({
                      id: catalog.id,
                      name: catalog.name,
                      slug: catalog.slug,
                      description: catalog.description ?? "",
                      parentId: catalog.parentId ?? "",
                    });
                  }}
                >
                  Edit
                </button>
                <button
                  className={btn("ghost", "px-3 py-1.5 text-red-500")}
                  disabled={busy}
                  onClick={() => setConfirming(catalog)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={draft !== null}
        title={draft?.id ? "Edit catalog" : "Create catalog"}
        onClose={() => setDraft(null)}
      >
        {draft ? (
          <form onSubmit={save} noValidate className="space-y-4">
            <Field label="Name" error={errors.name}>
              <input
                className={inputCls}
                value={draft.name}
                onChange={(e) =>
                  updateDraft({
                    name: e.target.value,
                    slug: draft.id ? draft.slug : slugify(e.target.value),
                  })
                }
                required
              />
            </Field>
            <Field label="Slug" error={errors.slug}>
              <input
                className={inputCls}
                value={draft.slug}
                onChange={(e) => updateDraft({ slug: e.target.value })}
                required
                pattern="[a-z0-9-]+"
                aria-invalid={errors.slug ? true : undefined}
              />
            </Field>
            <Field label="Description" error={errors.description}>
              <input
                className={inputCls}
                value={draft.description}
                onChange={(e) => updateDraft({ description: e.target.value })}
              />
            </Field>
            <Field label="Parent (optional)" error={errors.parentId}>
              <select
                className={inputCls}
                value={draft.parentId}
                onChange={(e) => updateDraft({ parentId: e.target.value })}
              >
                <option value="">— top level —</option>
                {(catalogs ?? [])
                  .filter((c) => c.id !== draft.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
            <button className={btn("primary", "w-full")} disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
          </form>
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={confirming !== null}
        title="Delete this catalog?"
        description={
          confirming ? (
            <>
              <strong>{confirming.name}</strong> will be removed. Catalogs that
              still have children or attached courses cannot be deleted; detach
              them first.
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
