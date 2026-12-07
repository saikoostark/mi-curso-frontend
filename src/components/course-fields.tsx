"use client";

import { useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { CourseVisibility } from "@/lib/types";
import { btn, Field, inputCls } from "@/lib/ui";
import { UploadButton } from "@/components/media-upload";
import type { FieldErrors } from "@/lib/form-errors";
import { dollarsToCents, flattenCatalogs } from "@/lib/course";

export interface CourseFormValue {
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  priceDollars: string;
  visibility: CourseVisibility;
  catalogIds: string[];
}

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export const EMPTY_COURSE: CourseFormValue = {
  title: "",
  slug: "",
  description: "",
  coverImageUrl: null,
  priceDollars: "0",
  visibility: "public",
  catalogIds: [],
};

export function CourseFields({
  value,
  onChange,
  errors,
}: {
  value: CourseFormValue;
  onChange: (next: CourseFormValue) => void;
  errors?: FieldErrors;
}) {
  const [catalogs, setCatalogs] = useState<
    { id: string; name: string; depth: number }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const tree = await api.getCatalogTree();
        if (!cancelled) {
          setCatalogs(flattenCatalogs(tree.catalogs));
        }
      } catch (err) {
        if (err instanceof ApiError && !cancelled) {
          setCatalogs([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const set = (key: keyof CourseFormValue) => (v: string) =>
    onChange({ ...value, [key]: v });

  return (
    <div className="space-y-4">
      <Field label="Title" error={errors?.title}>
        <input
          className={inputCls}
          value={value.title}
          onChange={(e) => {
            const title = e.target.value;
            onChange({
              ...value,
              title,
              slug: value.slug || slugify(title),
            });
          }}
          required
        />
      </Field>
      <Field label="Slug" error={errors?.slug}>
        <input
          className={inputCls}
          value={value.slug}
          onChange={(e) => set("slug")(e.target.value)}
          required
          pattern="[a-z0-9-]+"
          aria-invalid={errors?.slug ? true : undefined}
        />
      </Field>
      <Field label="Description" error={errors?.description}>
        <textarea
          className={`${inputCls} min-h-28`}
          value={value.description}
          onChange={(e) => set("description")(e.target.value)}
        />
      </Field>
      <Field label="Cover image" error={errors?.coverImageUrl}>
        <div className="flex flex-wrap items-center gap-4">
          {value.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value.coverImageUrl}
              alt=""
              className="h-24 w-40 rounded-xl border border-[var(--line)] object-cover"
            />
          ) : (
            <div className="flex h-24 w-40 items-center justify-center rounded-xl border border-dashed border-[var(--line)] text-xs text-[var(--muted)]">
              No cover
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <UploadButton
              accept="image/*"
              label={value.coverImageUrl ? "Replace image" : "Upload image"}
              onUploaded={(asset) =>
                onChange({ ...value, coverImageUrl: asset.publicUrl })
              }
            />
            {value.coverImageUrl ? (
              <button
                type="button"
                className={btn("ghost", "px-3 py-1.5 text-xs text-red-500")}
                onClick={() => onChange({ ...value, coverImageUrl: null })}
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Price (USD, 0 = free)"
          error={errors?.priceDollars ?? errors?.priceCents}
        >
          <input
            className={inputCls}
            value={value.priceDollars}
            onChange={(e) => set("priceDollars")(e.target.value)}
            placeholder="49.00"
          />
        </Field>
        <Field label="Visibility" error={errors?.visibility}>
          <select
            className={inputCls}
            value={value.visibility}
            onChange={(e) => set("visibility")(e.target.value)}
          >
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
        </Field>
      </div>
      {catalogs.length > 0 ? (
        <Field label="Catalogs" error={errors?.catalogIds}>
          <div className="max-h-44 space-y-1 overflow-auto rounded-xl border border-[var(--line)] p-3">
            {catalogs.map((catalog) => (
              <label
                key={catalog.id}
                className="flex items-center gap-2 text-sm"
                style={{ paddingLeft: `${catalog.depth * 14}px` }}
              >
                <input
                  type="checkbox"
                  className="accent-[var(--accent)]"
                  checked={value.catalogIds.includes(catalog.id)}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      catalogIds: e.target.checked
                        ? [...value.catalogIds, catalog.id]
                        : value.catalogIds.filter((id) => id !== catalog.id),
                    })
                  }
                />
                {catalog.name}
              </label>
            ))}
          </div>
        </Field>
      ) : null}
    </div>
  );
}

export function coursePriceCents(value: CourseFormValue): number | null {
  return dollarsToCents(value.priceDollars || "0");
}
