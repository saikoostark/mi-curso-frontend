"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import type { CourseView, CurriculumView, LessonView } from "@/lib/types";
import { LessonWatch } from "@/components/lesson-watch";
import { LessonComments } from "@/components/lesson-comments";
import { btn, cardCls } from "@/lib/ui";

/**
 * Video watching page for one lesson.
 *
 * The course page only lists the curriculum; a lesson opens here, with the
 * rest of the course as a playlist beside the player.
 */
function LessonWatchPage() {
  const params = useParams<{ id: string; lessonId: string }>();
  const searchParams = useSearchParams();
  const { status, user } = useSession();
  const courseId = params.id;
  const lessonId = params.lessonId;
  const rawViewAs = searchParams.get("viewAs");
  const viewAs =
    rawViewAs === "anonymous" || rawViewAs === "student" ? rawViewAs : null;

  const [course, setCourse] = useState<CourseView | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const courseData = await api.getCourse(courseId, viewAs);
        const curriculumData = await api.getCurriculum(courseId, viewAs);
        if (!cancelled) {
          setCourse(courseData);
          setCurriculum(curriculumData);
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError) {
            setError(err.message);
          } else {
            setNotFound(true);
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId, status, viewAs]);

  if (notFound) {
    return (
      <div className={`${cardCls} px-8 py-16 text-center`}>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Course not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          It may be private, unpublished, or gone.
        </p>
        <Link href="/courses" className={btn("primary", "mt-6")}>
          Back to catalogue
        </Link>
      </div>
    );
  }

  if (!course || !curriculum) {
    return <div className={`${cardCls} h-72 animate-pulse opacity-60`} />;
  }

  const lesson: LessonView | null =
    curriculum.sections
      .flatMap((section) => section.lessons)
      .find((item) => item.id === lessonId) ?? null;

  if (!lesson) {
    return (
      <div className={`${cardCls} px-8 py-16 text-center`}>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Lesson not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          It may have been removed from the curriculum.
        </p>
        <Link
          href={`/courses/${course.id}`}
          className={btn("primary", "mt-6")}
        >
          Back to the course
        </Link>
      </div>
    );
  }

  const canWatch = Boolean(
    course.viewer?.isOwner || course.viewer?.canAccessContent,
  );
  const commentProps = {
    courseId: course.id,
    lessonId: lesson.id,
    canComment: course.viewer?.enrollmentStatus === "active",
    currentUserId: user?.id ?? null,
    canModerate: Boolean(course.viewer?.isOwner || user?.isSuperuser),
  };

  // The API withholds the URL when the lesson is locked for this caller.
  if (!lesson.videoUrl) {
    return (
      <div>
        <div className={`${cardCls} px-8 py-16 text-center`}>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
            {lesson.title}
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {error ?? "This lesson is not available to watch on your account."}
          </p>
          <Link
            href={`/courses/${course.id}`}
            className={btn("primary", "mt-6")}
          >
            Back to the course
          </Link>
        </div>
        <LessonComments {...commentProps} />
      </div>
    );
  }

  return (
    <div>
      <LessonWatch
        lesson={lesson}
        curriculum={curriculum}
        course={course}
        backHref={`/courses/${course.id}`}
        canAccessContent={canWatch}
        hrefFor={(item) => `/courses/${course.id}/lessons/${item.id}`}
      />
      <LessonComments {...commentProps} />
    </div>
  );
}

export default function LessonWatchRoute() {
  return (
    <Suspense fallback={null}>
      <LessonWatchPage />
    </Suspense>
  );
}
