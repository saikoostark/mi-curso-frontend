"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { EnrollmentView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls } from "@/lib/ui";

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
        Everything you own — keep watching where you left off.
      </p>

      {rows === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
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
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {rows.map((enrollment) => (
            <li
              key={enrollment.id}
              className={`${cardCls} flex flex-col p-6`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={chipCls}>{enrollment.course.status}</span>
                {enrollment.status === "revoked" ? (
                  <span className={`${chipCls} text-red-500`}>revoked</span>
                ) : null}
              </div>
              <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold">
                {enrollment.course.title}
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Enrolled {new Date(enrollment.enrolledAt).toLocaleDateString()}
              </p>
              <Link
                href={`/learning/${enrollment.course.id}`}
                className={btn("primary", "mt-4 self-start px-4 py-1.5 text-xs")}
              >
                Open course →
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
