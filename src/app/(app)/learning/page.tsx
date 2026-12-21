"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { EnrollmentView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { CourseCard } from "@/components/course-card";
import { CourseBadge } from "@/components/course-badge";
import { btn, cardCls } from "@/lib/ui";
import { formatDuration, formatPrice, ownerName } from "@/lib/course";

/**
 * My Learning mirrors the catalogue grid: the same responsive columns, card
 * recipe and pager. Opening a card goes to the course page (the single place
 * to learn and, when needed, enroll).
 */
export default function LearningPage() {
  const [rows, setRows] = useState<EnrollmentView[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listMyEnrollments({ page, limit: 12 });
        if (!cancelled) {
          setRows(data.page);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load enrollments.",
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <div>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        My Learning
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Everything you own — open a course to keep watching.
      </p>

      {rows === null ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className={`${cardCls} h-56 animate-pulse opacity-60`}
            />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-16 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            No enrollments yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Once checkout lands you can grab courses from the catalogue — the
            shelf fills instantly.
          </p>
          <Link href="/courses" className={btn("primary", "mt-6")}>
            Browse courses
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((enrollment) => {
            const course = enrollment.course;
            return (
              <CourseCard
                key={enrollment.id}
                href={`/courses/${course.id}`}
                title={course.title}
                description={
                  course.contentAvailable
                    ? "Open the course page to pick a lesson."
                    : "This course was removed; its content is no longer available."
                }
                coverImageUrl={course.coverImageUrl}
                compact
                badges={
                  <>
                    <CourseBadge>{course.status}</CourseBadge>
                    {enrollment.status === "revoked" ? (
                      <CourseBadge tone="admin">revoked</CourseBadge>
                    ) : null}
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
  );
}
