"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { CourseView, CurriculumView, LessonView } from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { HlsPlayer } from "@/components/hls-player";
import { btn, cardCls, chipCls } from "@/lib/ui";

export default function LearningCoursePage() {
  const params = useParams<{ courseId: string }>();
  const courseId = params.courseId;
  const [course, setCourse] = useState<CourseView | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<LessonView | null>(null);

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
      <Link href="/learning" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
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
        <div className={`${cardCls} mt-8 px-8 py-12 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            No entitlement on this account
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Preview lessons below are still watchable; the rest unlock with
            enrollment.
          </p>
        </div>
      ) : null}

      <div className="mt-8 space-y-4">
        {curriculum.sections.map((section, si) => (
          <div key={section.id} className={`${cardCls} p-6`}>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              <span className="mr-2 text-[var(--accent)]">
                {String(si + 1).padStart(2, "0")}
              </span>
              {section.title}
            </h2>
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {section.lessons.map((lesson) => {
                const open = canAccess || lesson.isPreview;
                return (
                  <li
                    key={lesson.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-semibold">
                        {lesson.title}
                      </span>
                      {lesson.isPreview ? (
                        <span className="rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                          PREVIEW
                        </span>
                      ) : null}
                    </span>
                    <span className="flex items-center gap-3 text-xs text-[var(--muted)]">
                      {lesson.durationSeconds
                        ? `${Math.round(lesson.durationSeconds / 60)} min`
                        : ""}
                      {open && lesson.videoUrl ? (
                        <button
                          className={btn("secondary", "px-3 py-1 text-xs")}
                          onClick={() => setPlaying(lesson)}
                        >
                          Watch
                        </button>
                      ) : (
                        <span className={chipCls}>locked</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <Dialog
        open={playing !== null}
        title={playing?.title ?? ""}
        onClose={() => setPlaying(null)}
      >
        {playing?.videoUrl ? (
          <>
            <HlsPlayer src={playing.videoUrl} title={playing.title} />
            {playing.description ? (
              <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                {playing.description}
              </p>
            ) : null}
            {playing.attachments?.length > 0 ? (
              <div className="mt-5 border-t border-[var(--line)] pt-4">
                <h3 className="font-[family-name:var(--font-display)] text-sm font-bold">
                  Lesson files
                </h3>
                <ul className="mt-2 space-y-3">
                  {playing.attachments.map((attachment) =>
                    attachment.kind === "image" && attachment.url ? (
                      <li key={attachment.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={attachment.url}
                          alt={attachment.name}
                          className="max-h-64 w-full rounded-xl border border-[var(--line)] object-contain"
                        />
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          {attachment.name}
                        </p>
                      </li>
                    ) : (
                      <li
                        key={attachment.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
                      >
                        <span className="truncate">{attachment.name}</span>
                        {attachment.url ? (
                          <a
                            href={attachment.url}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 text-xs font-bold text-[var(--accent)]"
                          >
                            Download
                          </a>
                        ) : null}
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ) : null}
          </>
        ) : null}
      </Dialog>
    </div>
  );
}
