"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import type {
  CourseView,
  CurriculumView,
  LessonAttachmentView,
  LessonView,
} from "@/lib/types";
import {
  HlsPlayer,
  type HlsPlayerHandle,
  type HlsPlayerMode,
} from "@/components/hls-player";
import { LessonNotes } from "@/components/lesson-notes";
import {
  CurriculumAccordion,
  formatMinutes,
} from "@/components/curriculum-accordion";
import { cardCls } from "@/lib/ui";

/** `localStorage` key that remembers the reader's video size. */
const MODE_STORAGE_KEY = "micurso-player-mode";

/** Saved video size, or `normal` when nothing is stored yet. */
function readSavedMode(): HlsPlayerMode {
  if (typeof window === "undefined") {
    return "normal";
  }
  try {
    return window.localStorage.getItem(MODE_STORAGE_KEY) === "theater"
      ? "theater"
      : "normal";
  } catch {
    return "normal";
  }
}

function AttachmentList({
  attachments,
}: {
  attachments: LessonAttachmentView[];
}) {
  return (
    <ul className="space-y-2">
      {attachments.map((attachment) =>
        attachment.kind === "image" && attachment.url ? (
          <li key={attachment.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={attachment.url}
              alt={attachment.name}
              loading="lazy"
              className="max-h-52 w-full rounded-lg border border-[var(--line)] object-contain"
            />
            <p className="mt-1 truncate text-xs text-[var(--muted)]">
              {attachment.name}
            </p>
          </li>
        ) : (
          <li
            key={attachment.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
          >
            <span className="min-w-0 truncate">{attachment.name}</span>
            {attachment.url ? (
              <a
                href={attachment.url}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 text-xs font-bold text-[var(--accent)] hover:underline"
              >
                Download
              </a>
            ) : null}
          </li>
        ),
      )}
    </ul>
  );
}

/** Course summary shown when the reader scrolls past the player. */
function CourseInfo({ course }: { course: CourseView }) {
  const instructor =
    [course.owner.firstName, course.owner.lastName]
      .filter(Boolean)
      .join(" ") || course.owner.username;

  return (
    <section aria-label="Course information" className={`${cardCls} mt-8 p-6`}>
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
        About this course
      </h2>
      {course.description ? (
        <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-[var(--muted)]">
          {course.description}
        </p>
      ) : (
        <p className="mt-3 text-sm text-[var(--muted)]">
          The instructor has not added a description yet.
        </p>
      )}

      <dl className="mt-5 grid gap-4 border-t border-[var(--line)] pt-5 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
            Instructor
          </dt>
          <dd className="mt-1 flex items-center gap-2 font-semibold">
            {course.owner.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={course.owner.avatarUrl}
                alt={`${instructor} avatar`}
                className="size-7 rounded-full border border-[var(--line)] object-cover"
              />
            ) : (
              <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-xs font-extrabold text-[var(--on-accent)]">
                {instructor.slice(0, 1).toUpperCase()}
              </span>
            )}
            {instructor}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
            Learners
          </dt>
          <dd className="mt-1 font-semibold">{course.enrollmentCount}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
            Catalogs
          </dt>
          <dd className="mt-1 flex flex-wrap gap-1.5">
            {course.catalogs.length > 0 ? (
              course.catalogs.map((catalog) => (
                <Link
                  key={catalog.id}
                  href={`/courses?catalogId=${catalog.id}`}
                  className="rounded-full border border-[var(--line)] px-2 py-0.5 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {catalog.name}
                </Link>
              ))
            ) : (
              <span className="text-xs text-[var(--muted)]">Uncategorized</span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}

/**
 * The video watching page: one lesson in the player and the rest of the course
 * as a playlist beside it.
 *
 * `normal` is the default aside layout (player and playlist share the row);
 * `theater` stretches the player across the page and pushes the playlist below
 * it. The playlist is always visible — there is no hide control. Scrolling past
 * the player reveals the course information panel.
 */
export function LessonWatch({
  lesson,
  curriculum,
  course,
  backHref,
  canAccessContent,
  canKeepNotes = false,
  hrefFor,
}: {
  lesson: LessonView;
  curriculum: CurriculumView;
  course: CourseView;
  backHref: string;
  canAccessContent: boolean;
  /** Only actively enrolled learners can keep private notes. */
  canKeepNotes?: boolean;
  hrefFor: (lesson: LessonView) => string;
}) {
  const [mode, setMode] = useState<HlsPlayerMode>(readSavedMode);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(lesson.durationSeconds ?? 0);
  const playerRef = useRef<HlsPlayerHandle | null>(null);

  const handleProgress = useCallback((time: number, total: number) => {
    setCurrentTime(time);
    setDuration(total);
  }, []);
  const handleReady = useCallback((handle: HlsPlayerHandle | null) => {
    playerRef.current = handle;
  }, []);
  const seekTo = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds);
  }, []);

  function chooseMode(next: HlsPlayerMode) {
    setMode(next);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      /* non-fatal */
    }
  }

  const split = mode === "normal";

  return (
    <div>
      <Link
        href={backHref}
        className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
      >
        ← {course.title}
      </Link>

      <div
        className={`mt-4 grid items-start gap-6 ${
          split ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""
        }`}
      >
        <section aria-label="Lesson player" className="min-w-0 space-y-4">
          <HlsPlayer
            src={lesson.videoUrl ?? ""}
            title={lesson.title}
            poster={lesson.thumbnailUrl ?? undefined}
            mode={mode}
            onToggleMode={() =>
              chooseMode(mode === "normal" ? "theater" : "normal")
            }
            onProgress={handleProgress}
            onReady={handleReady}
          />

          <div className={`${cardCls} p-5`}>
            <div className="flex flex-wrap items-center gap-2">
              {lesson.isPreview ? (
                <span className="rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                  PREVIEW
                </span>
              ) : null}
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
                {lesson.title}
              </h1>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {formatMinutes(lesson.durationSeconds)}
              {lesson.attachments.length > 0
                ? ` · ${lesson.attachments.length} file${lesson.attachments.length === 1 ? "" : "s"}`
                : ""}
            </p>
            {lesson.description ? (
              <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-[var(--muted)]">
                {lesson.description}
              </p>
            ) : null}
            {lesson.attachments.length > 0 ? (
              <div className="mt-5 border-t border-[var(--line)] pt-4">
                <h2 className="mb-2 text-xs font-bold tracking-wide text-[var(--muted)] uppercase">
                  Lesson files
                </h2>
                <AttachmentList attachments={lesson.attachments} />
              </div>
            ) : null}
          </div>

          {canKeepNotes ? (
            <LessonNotes
              key={lesson.id}
              courseId={course.id}
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              currentTime={currentTime}
              duration={duration}
              seekTo={seekTo}
            />
          ) : null}
        </section>

        <aside
          aria-label="Playlist"
          className={
            split ? "min-w-0" : "min-w-0 xl:mx-auto xl:w-full xl:max-w-4xl"
          }
        >
          <CurriculumAccordion
            curriculum={curriculum}
            canAccessContent={canAccessContent}
            coverImageUrl={course.coverImageUrl}
            activeLessonId={lesson.id}
            hrefFor={hrefFor}
            title="Playlist"
            compact
          />
        </aside>
      </div>

      <CourseInfo course={course} />
    </div>
  );
}
