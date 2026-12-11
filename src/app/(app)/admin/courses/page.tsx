"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CourseView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { formatDuration, formatPrice } from "@/lib/course";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseView[] | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [visibility, setVisibility] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<CourseView | null>(null);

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
        const data = await api.admin.listCourses({
          page,
          limit: 15,
          search: debounced || undefined,
          status: status || undefined,
          visibility: visibility || undefined,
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
  }, [page, debounced, status, visibility]);

  async function reload() {
    const data = await api.admin.listCourses({
      page,
      limit: 15,
      search: debounced || undefined,
      status: status || undefined,
      visibility: visibility || undefined,
    });
    setCourses(data.page);
    setTotalPages(data.pagination.totalPages);
  }

  async function setStatusOf(course: CourseView, next: CourseView["status"]) {
    setBusy(true);
    try {
      await api.admin.updateCourse(course.id, { status: next });
      toast.success(`${course.title} → ${next}.`);
      await reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(course: CourseView) {
    setBusy(true);
    try {
      await api.admin.deleteCourse(course.id);
      toast.success("Course deleted.");
      setConfirming(null);
      await reload();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <AdminNav />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        All courses
      </h1>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Title, slug, creator email/username…"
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
        <select
          className={`${inputCls} w-auto`}
          value={visibility}
          onChange={(e) => {
            setVisibility(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Any visibility</option>
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>
      </div>

      {courses === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : courses.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}>
          No courses match.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {courses.map((course) => (
            <li
              key={course.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-3 p-5`}
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  <span className={chipCls}>{course.status}</span>
                  <span className={chipCls}>{course.visibility}</span>
                  <Link
                    href={`/courses/${course.id}`}
                    className="truncate hover:text-[var(--accent)]"
                  >
                    {course.title}
                  </Link>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {course.owner.username} · {formatPrice(course.priceCents)} ·{" "}
                  {formatDuration(course.durationSeconds) || "no video"} ·{" "}
                  {course.enrollmentCount} enrolled
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {course.status !== "published" ? (
                  <button
                    className={btn("secondary", "px-3 py-1.5")}
                    disabled={busy}
                    onClick={() => void setStatusOf(course, "published")}
                  >
                    Publish
                  </button>
                ) : (
                  <button
                    className={btn("secondary", "px-3 py-1.5")}
                    disabled={busy}
                    onClick={() => void setStatusOf(course, "draft")}
                  >
                    Unpublish
                  </button>
                )}
                <button
                  className={btn("ghost", "px-3 py-1.5 text-red-500")}
                  disabled={busy}
                  onClick={() => setConfirming(course)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      <ConfirmDialog
        open={confirming !== null}
        title="Delete this course?"
        description={
          confirming ? (
            <>
              <strong>{confirming.title}</strong> will be soft-deleted and
              detached from its catalogs. Enrollments and purchase history are
              preserved.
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
