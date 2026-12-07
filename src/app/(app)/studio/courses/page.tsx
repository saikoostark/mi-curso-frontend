"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CourseView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { formatPrice } from "@/lib/course";

const STATUS_STYLE: Record<string, string> = {
  published: "text-[var(--accent)] border-[var(--accent)]/40",
  draft: "text-amber-500 border-amber-500/40",
  archived: "text-[var(--muted)] border-[var(--line)]",
};

export default function StudioCoursesPage() {
  const [courses, setCourses] = useState<CourseView[] | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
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
        const data = await api.listMyCourses({
          page,
          limit: 12,
          search: debounced || undefined,
          status: status || undefined,
        });
        if (!cancelled) {
          setCourses(data.page);
          setTotalPages(data.pagination.totalPages);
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
  }, [page, debounced, status]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Your studio
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Every account can author — no application, no gatekeeper.
          </p>
        </div>
        <Link href="/studio/courses/new" className={btn("primary")}>
          New course
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Search your courses…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={`${inputCls} w-auto`}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Any status</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {courses === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : courses.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-16 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            No courses yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Draft one, build its curriculum, publish when it ships.
          </p>
          <Link
            href="/studio/courses/new"
            className={btn("primary", "mt-6")}
          >
            Create your first course
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {courses.map((course) => (
            <li
              key={course.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-4 p-5`}
            >
              <div className="flex min-w-0 items-center gap-3">
                {course.coverImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={course.coverImageUrl}
                    alt=""
                    className="h-12 w-20 shrink-0 rounded-lg border border-[var(--line)] object-cover"
                  />
                ) : null}
                <div className="min-w-0">
                <p className="flex items-center gap-2">
                  <span
                    className={`${chipCls} ${STATUS_STYLE[course.status] ?? ""}`}
                  >
                    {course.status}
                  </span>
                  <Link
                    href={`/studio/courses/${course.id}`}
                    className="truncate font-[family-name:var(--font-display)] font-bold hover:text-[var(--accent)]"
                  >
                    {course.title}
                  </Link>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {formatPrice(course.priceCents)} · {course.visibility} ·{" "}
                  {course.enrollmentCount} enrolled
                </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/studio/courses/${course.id}/curriculum`}
                  className={btn("secondary", "px-4 py-1.5 text-xs")}
                >
                  Curriculum
                </Link>
                <Link
                  href={`/studio/courses/${course.id}`}
                  className={btn("secondary", "px-4 py-1.5 text-xs")}
                >
                  Edit
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
