"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CatalogTreeNode, CourseFilters, CourseView } from "@/lib/types";
import { useSession } from "@/lib/auth/session";
import { Pager } from "@/components/pager";
import { CourseCard } from "@/components/course-card";
import { CourseBadge } from "@/components/course-badge";
import { btn, cardCls, inputCls } from "@/lib/ui";
import {
  dollarsToCents,
  flattenCatalogs,
  formatDuration,
  formatPrice,
  ownerName,
} from "@/lib/course";

/** Which ordering the sidebar asks the API for. */
const SORTS: Record<string, { sort: string; order: string; label: string }> = {
  newest: { sort: "publishedAt", order: "desc", label: "Newest" },
  popular: { sort: "enrollmentCount", order: "desc", label: "Most popular" },
  rating: { sort: "rating", order: "desc", label: "Highest rated" },
  "price-low": { sort: "priceCents", order: "asc", label: "Price: low to high" },
  "price-high": { sort: "priceCents", order: "desc", label: "Price: high to low" },
  shortest: { sort: "durationSeconds", order: "asc", label: "Shortest" },
};

/** Text inputs before they become numeric API filters. */
interface DraftFilters {
  minPrice: string;
  maxPrice: string;
  minDuration: string;
  maxDuration: string;
  minRating: number;
  catalogIds: string[];
  sort: string;
}

const EMPTY_DRAFT: DraftFilters = {
  minPrice: "",
  maxPrice: "",
  minDuration: "",
  maxDuration: "",
  minRating: 0,
  catalogIds: [],
  sort: "newest",
};

/** Dollars and minutes in the UI; cents and seconds on the wire. */
function toFilters(draft: DraftFilters): CourseFilters {
  const sort = SORTS[draft.sort] ?? SORTS.newest;
  return {
    minPriceCents: draft.minPrice ? dollarsToCents(draft.minPrice) : undefined,
    maxPriceCents: draft.maxPrice ? dollarsToCents(draft.maxPrice) : undefined,
    minDurationSeconds: draft.minDuration
      ? Number(draft.minDuration) * 60
      : undefined,
    maxDurationSeconds: draft.maxDuration
      ? Number(draft.maxDuration) * 60
      : undefined,
    minRating: draft.minRating || undefined,
    catalogIds: draft.catalogIds.length ? draft.catalogIds : undefined,
    sort: sort.sort,
    order: sort.order,
  };
}

/** A quick preset chip. */
function QuickChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
        active
          ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
          : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--accent)]/50"
      }`}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-semibold text-[var(--muted)]">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}

function CoursesClient() {
  const searchParams = useSearchParams();
  const { user } = useSession();
  const initialCatalogId = searchParams.get("catalogId");

  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [draft, setDraft] = useState<DraftFilters>(() => ({
    ...EMPTY_DRAFT,
    catalogIds: initialCatalogId ? [initialCatalogId] : [],
  }));
  const [applied, setApplied] = useState<CourseFilters>(() =>
    toFilters({
      ...EMPTY_DRAFT,
      catalogIds: initialCatalogId ? [initialCatalogId] : [],
    }),
  );
  const [courses, setCourses] = useState<CourseView[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [catalogs, setCatalogs] = useState<CatalogTreeNode[]>([]);
  const [catalogsOpen, setCatalogsOpen] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    api
      .getCatalogTree()
      .then((tree) => {
        if (!cancelled) setCatalogs(tree.catalogs);
      })
      .catch(() => {
        /* The catalogue still works without the filter tree. */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listPublicCourses({
          page,
          limit: 12,
          search: debounced || undefined,
          ...applied,
        });
        if (!cancelled) {
          setCourses(data.page);
          setTotalPages(data.pagination.totalPages);
          setTotal(data.pagination.total);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load courses.",
          );
          setCourses([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, debounced, applied]);

  /** Escape closes the drawer and the open drawer locks page scrolling. */
  useEffect(() => {
    if (!filtersOpen) {
      return;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [filtersOpen]);

  const flatCatalogs = useMemo(() => flattenCatalogs(catalogs), [catalogs]);

  function apply(next: DraftFilters) {
    setDraft(next);
    setApplied(toFilters(next));
    setPage(1);
  }

  function reset() {
    setSearch("");
    setDebounced("");
    apply(EMPTY_DRAFT);
  }

  function toggleCatalog(id: string) {
    setDraft((current) => ({
      ...current,
      catalogIds: current.catalogIds.includes(id)
        ? current.catalogIds.filter((value) => value !== id)
        : [...current.catalogIds, id],
    }));
  }

  const draftIsDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(EMPTY_DRAFT),
    [draft],
  );
  const hasFilters =
    draftIsDirty || Boolean(debounced) || draft.catalogIds.length > 0;

  const activeCount =
    (draft.minPrice || draft.maxPrice ? 1 : 0) +
    (draft.minDuration || draft.maxDuration ? 1 : 0) +
    (draft.minRating ? 1 : 0) +
    (draft.catalogIds.length ? 1 : 0) +
    (draft.sort !== "newest" ? 1 : 0);

  // Full oversight of every course: superusers, or staff holding `courses:read`.
  const isStaff = Boolean(
    user?.isSuperuser ||
      (user?.isStaff && user.attributes?.includes("courses:read")),
  );

  return (
    <div>
      <div className="relative mb-8">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-[var(--muted)]"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          className={`${inputCls} w-full py-4 pr-5 pl-13 text-base`}
          placeholder="Search courses, topics and authors…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search courses"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-expanded={filtersOpen}
            aria-controls="course-filters"
            className={btn("secondary", "gap-2")}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="size-4"
            >
              <path d="M3 5h18M6 12h12M10 19h4" strokeLinecap="round" />
            </svg>
            Filters
            {activeCount > 0 ? (
              <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--on-accent)]">
                {activeCount}
              </span>
            ) : null}
          </button>
          <p className="text-sm text-[var(--muted)]">
            {courses === null
              ? "Loading…"
              : `${total} course${total === 1 ? "" : "s"}`}
            {hasFilters ? " match your filters" : ""}
          </p>
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={reset}
            className="text-xs font-bold text-[var(--accent)]"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setFiltersOpen(false)}
        className={`fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
          filtersOpen
            ? "opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* Slide-in filter drawer, anchored to the left edge of the viewport. */}
      <aside
        id="course-filters"
        aria-label="Course filters"
        aria-hidden={!filtersOpen}
        className={`fixed inset-y-0 left-0 z-[60] flex w-[min(22rem,88vw)] flex-col border-r border-[var(--line)] bg-[var(--bg)] shadow-2xl transition-transform duration-300 ease-out ${
          filtersOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-extrabold">
            Filters
          </h2>
          <button
            type="button"
            onClick={() => setFiltersOpen(false)}
            aria-label="Close filters"
            className="grid size-8 place-items-center rounded-full border border-[var(--line)] text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="size-4"
            >
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <h3 className="mb-2 text-xs font-extrabold tracking-wide text-[var(--muted)] uppercase">
              Price
            </h3>
            <div className="mb-2 flex flex-wrap gap-1.5">
              <QuickChip
                active={draft.minPrice === "" && draft.maxPrice === "0"}
                onClick={() => apply({ ...draft, minPrice: "", maxPrice: "0" })}
              >
                Free
              </QuickChip>
              <QuickChip
                active={draft.minPrice === "" && draft.maxPrice === "25"}
                onClick={() => apply({ ...draft, minPrice: "", maxPrice: "25" })}
              >
                Under $25
              </QuickChip>
              <QuickChip
                active={draft.minPrice === "25" && draft.maxPrice === "100"}
                onClick={() =>
                  apply({ ...draft, minPrice: "25", maxPrice: "100" })
                }
              >
                $25–$100
              </QuickChip>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Min $">
                <input
                  type="number"
                  min={0}
                  className={`${inputCls} w-full px-3 py-2 text-sm`}
                  value={draft.minPrice}
                  onChange={(e) =>
                    setDraft({ ...draft, minPrice: e.target.value })
                  }
                />
              </Field>
              <Field label="Max $">
                <input
                  type="number"
                  min={0}
                  className={`${inputCls} w-full px-3 py-2 text-sm`}
                  value={draft.maxPrice}
                  onChange={(e) =>
                    setDraft({ ...draft, maxPrice: e.target.value })
                  }
                />
              </Field>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-extrabold tracking-wide text-[var(--muted)] uppercase">
              Duration
            </h3>
            <div className="mb-2 flex flex-wrap gap-1.5">
              <QuickChip
                active={draft.minDuration === "" && draft.maxDuration === "60"}
                onClick={() =>
                  apply({ ...draft, minDuration: "", maxDuration: "60" })
                }
              >
                Under 1h
              </QuickChip>
              <QuickChip
                active={draft.minDuration === "60" && draft.maxDuration === "180"}
                onClick={() =>
                  apply({ ...draft, minDuration: "60", maxDuration: "180" })
                }
              >
                1–3h
              </QuickChip>
              <QuickChip
                active={draft.minDuration === "180" && draft.maxDuration === ""}
                onClick={() =>
                  apply({ ...draft, minDuration: "180", maxDuration: "" })
                }
              >
                3h+
              </QuickChip>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Min min">
                <input
                  type="number"
                  min={0}
                  className={`${inputCls} w-full px-3 py-2 text-sm`}
                  value={draft.minDuration}
                  onChange={(e) =>
                    setDraft({ ...draft, minDuration: e.target.value })
                  }
                />
              </Field>
              <Field label="Max min">
                <input
                  type="number"
                  min={0}
                  className={`${inputCls} w-full px-3 py-2 text-sm`}
                  value={draft.maxDuration}
                  onChange={(e) =>
                    setDraft({ ...draft, maxDuration: e.target.value })
                  }
                />
              </Field>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-extrabold tracking-wide text-[var(--muted)] uppercase">
              Rating
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {[4.5, 4, 3].map((value) => (
                <QuickChip
                  key={value}
                  active={draft.minRating === value}
                  onClick={() => apply({ ...draft, minRating: value })}
                >
                  {value}+
                </QuickChip>
              ))}
              <QuickChip
                active={draft.minRating === 0}
                onClick={() => apply({ ...draft, minRating: 0 })}
              >
                Any
              </QuickChip>
            </div>
          </section>

          <section>
            <button
              type="button"
              onClick={() => setCatalogsOpen((open) => !open)}
              aria-expanded={catalogsOpen}
              className="mb-2 flex w-full items-center justify-between text-xs font-extrabold tracking-wide text-[var(--muted)] uppercase"
            >
              Catalogs
              <span aria-hidden="true">{catalogsOpen ? "−" : "+"}</span>
            </button>
            {catalogsOpen ? (
              flatCatalogs.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">Loading…</p>
              ) : (
                <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
                  {flatCatalogs.map((catalog) => (
                    <li key={catalog.id}>
                      <label
                        className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-sm hover:bg-[var(--accent)]/5"
                        style={{ paddingLeft: `${catalog.depth * 12 + 4}px` }}
                      >
                        <input
                          type="checkbox"
                          checked={draft.catalogIds.includes(catalog.id)}
                          onChange={() => toggleCatalog(catalog.id)}
                          className="size-3.5 accent-[var(--accent)]"
                        />
                        <span className="truncate">{catalog.name}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
            {draft.catalogIds.length > 0 ? (
              <p className="mt-2 text-[11px] text-[var(--muted)]">
                Includes every course filed under the selected catalogs.
              </p>
            ) : null}
          </section>

          <section>
            <Field label="Sort by">
              <select
                className={`${inputCls} w-full px-3 py-2 text-sm`}
                value={draft.sort}
                onChange={(e) => apply({ ...draft, sort: e.target.value })}
              >
                {Object.entries(SORTS).map(([value, sort]) => (
                  <option key={value} value={value}>
                    {sort.label}
                  </option>
                ))}
              </select>
            </Field>
          </section>
        </div>

        <div className="flex gap-2 border-t border-[var(--line)] px-5 py-4">
          <button
            type="button"
            className={btn("primary", "flex-1")}
            onClick={() => {
              apply(draft);
              setFiltersOpen(false);
            }}
          >
            Apply
          </button>
          <button
            type="button"
            className={btn("secondary", "flex-1")}
            onClick={reset}
          >
            Reset
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        {courses === null ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className={`${cardCls} h-56 animate-pulse opacity-60`} />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className={`${cardCls} px-8 py-16 text-center`}>
            <p className="font-[family-name:var(--font-display)] text-lg font-bold">
              Nothing here yet
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {hasFilters
                ? "No published courses match these filters. Try widening the range."
                : "The catalogue fills up as authors publish — try opening your own studio."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={reset}
                className={btn("secondary", "mt-5")}
              >
                Reset filters
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((course) => {
              const isOwner = Boolean(user && course.ownerId === user.id);
              return (
                <CourseCard
                  key={course.id}
                  href={`/courses/${course.id}`}
                  title={course.title}
                  description={course.description ?? "No description yet."}
                  coverImageUrl={course.coverImageUrl}
                  compact
                  badges={
                    <>
                      <CourseBadge>{course.status}</CourseBadge>
                      {isStaff ? <CourseBadge tone="admin">Admin</CourseBadge> : null}
                      {isOwner ? <CourseBadge tone="owner">Yours</CourseBadge> : null}
                    </>
                  }
                  price={formatPrice(course.priceCents)}
                  author={{
                    name: ownerName(course.owner),
                    avatarUrl: course.owner.avatarUrl,
                  }}
                  rating={{
                    average: course.ratingAverage,
                    count: course.ratingCount,
                    commentCount: course.commentCount,
                  }}
                  meta={
                    <>
                      {formatDuration(course.durationSeconds) || "No video"}
                      {" · "}
                      {course.enrollmentCount} enrolled
                    </>
                  }
                />
              );
            })}
          </div>
        )}

        <Pager page={page} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={null}>
      <CoursesClient />
    </Suspense>
  );
}
