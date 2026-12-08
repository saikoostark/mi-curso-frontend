"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { CourseView, CurriculumView } from "@/lib/types";
import { CurriculumAccordion } from "@/components/curriculum-accordion";
import { btn, cardCls } from "@/lib/ui";

export default function LearningCoursePage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params.courseId;
  const [course, setCourse] = useState<CourseView | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const courseData = await api.getCourse(courseId);
        const curriculumData = await api.getCurriculum(courseId);
        if (!cancelled) {
          setCourse(courseData);
          setCurriculum(curriculumData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Could not load this course.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  if (error) {
    return (
      <div className={`${cardCls} px-8 py-16 text-center`}>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Not available
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">{error}</p>
        <Link href="/learning" className={btn("primary", "mt-6")}>
          Back to My Learning
        </Link>
      </div>
    );
  }

  if (!course || !curriculum) {
    return <div className={`${cardCls} h-72 animate-pulse opacity-60`} />;
  }

  const canAccess = Boolean(
    course.viewer?.canAccessContent || course.viewer?.isOwner,
  );

  return (
    <div>
      <Link
        href="/learning"
        className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
      >
        ← My Learning
      </Link>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        {course.title}
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {curriculum.totalLessons} lessons ·{" "}
        {Math.round(curriculum.totalDurationSeconds / 3600)} h total
      </p>

      {!canAccess ? (
        <div className={`${cardCls} mt-6 px-8 py-8 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            No entitlement on this account
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Preview lessons below are still watchable; the rest unlock with
            enrollment.
          </p>
        </div>
      ) : null}

      <div className="mt-8">
        <CurriculumAccordion
          curriculum={curriculum}
          canAccessContent={canAccess}
          coverImageUrl={course.coverImageUrl}
          hrefFor={(lesson) => `/courses/${courseId}/lessons/${lesson.id}`}
        />
      </div>
    </div>
  );
}
