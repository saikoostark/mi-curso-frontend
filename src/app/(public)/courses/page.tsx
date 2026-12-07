"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CourseView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { cardCls, chipCls, inputCls } from "@/lib/ui";
import { formatPrice, ownerName } from "@/lib/course";

function CoursesClient() {
  const searchParams = useSearchParams();
  const catalogId = searchParams.get("catalogId") ?? undefined;
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [courses, setCourses] = useState<CourseView[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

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
        const data = await api.listPublicCourses({
          page,
          limit: 12,
          search: debounced || undefined,
          catalogId,
        });
        if (!cancelled) {
          setCourses(data.page);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load courses.",
          );
          setCourses([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, debounced, catalogId]);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Course catalogue
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Published, public and priced once — no subscriptions.
          </p>
        </div>
        <input
          className={`${inputCls} w-full max-w-xs`}
          placeholder="Search titles…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {courses === null ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`${cardCls} h-56 animate-pulse opacity-60`} />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className={`${cardCls} px-8 py-16 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            Nothing here yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {debounced || catalogId
              ? "No published courses match this filter."
              : "The catalogue fills up as authors publish — try opening your own studio."}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/courses/${course.id}`}
              className={`${cardCls} group flex flex-col p-6 transition hover:-translate-y-1 hover:border-[var(--accent)]/60 hover:shadow-xl hover:shadow-[var(--glow-a)]`}
            >
              {course.coverImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={course.coverImageUrl}
                  alt=""
                  className="mb-4 h-36 w-full rounded-xl border border-[var(--line)] object-cover"
                />
              ) : null}
              <div className="flex items-center justify-between">
                <span className={chipCls}>{course.status}</span>
                <span className="font-[family-name:var(--font-display)] font-bold text-[var(--accent)]">
                  {formatPrice(course.priceCents)}
                </span>
              </div>
              <h2 className="mt-4 font-[family-name:var(--font-display)] text-lg leading-snug font-bold group-hover:text-[var(--accent)]">
                {course.title}
              </h2>
              <p className="mt-2 line-clamp-2 flex-1 text-sm text-[var(--muted)]">
                {course.description ?? "No description yet."}
              </p>
              <p className="mt-4 text-xs text-[var(--muted)]">
                {ownerName(course.owner)} · {course.enrollmentCount} enrolled
              </p>
            </Link>
          ))}
        </div>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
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
