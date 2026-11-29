"use client";

import { useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { CourseVisibility } from "@/lib/types";
import { Field, inputCls } from "@/lib/ui";
import { dollarsToCents, flattenCatalogs } from "@/lib/course";

export interface CourseFormValue {
  title: string;
  slug: string;
  description: string;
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
  priceDollars: "0",
  visibility: "public",
  catalogIds: [],
};

export function CourseFields({
  value,
  onChange,
}: {
  value: CourseFormValue;
  onChange: (next: CourseFormValue) => void;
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
      <Field label="Title">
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
      <Field label="Slug">
        <input
          className={inputCls}
          value={value.slug}
          onChange={(e) => set("slug")(e.target.value)}
          required
          pattern="[a-z0-9-]+"
        />
      </Field>
      <Field label="Description">
        <textarea
          className={`${inputCls} min-h-28`}
          value={value.description}
          onChange={(e) => set("description")(e.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price (USD, 0 = free)">
          <input
            className={inputCls}
            value={value.priceDollars}
            onChange={(e) => set("priceDollars")(e.target.value)}
            placeholder="49.00"
          />
        </Field>
        <Field label="Visibility">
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
        <Field label="Catalogs">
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
