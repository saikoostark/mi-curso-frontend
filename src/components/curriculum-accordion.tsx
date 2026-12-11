"use client";

import Link from "next/link";
import { useState } from "react";
import type { CurriculumView, LessonView, SectionView } from "@/lib/types";
import { cardCls, chipCls } from "@/lib/ui";
import { formatDuration } from "@/lib/course";

/**
 * Whether this caller may play the lesson.
 *
 * The API withholds `videoUrl` whenever the lesson is locked for the caller,
 * so a present URL is the authoritative answer. This also keeps the creator's
 * own lessons open when the viewer flags are still loading.
 */
export function canPlayLesson(lesson: LessonView): boolean {
  return Boolean(lesson.videoUrl);
}

/** `153` -> `3 min`. */
export function formatMinutes(seconds: number | null): string {
  if (!seconds) {
    return "";
  }
  const minutes = Math.round(seconds / 60);
  return minutes > 0 ? `${minutes} min` : "< 1 min";
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 16:9 thumbnail, with a gradient placeholder when the image is missing. */
export function LessonThumb({
  src,
  className = "",
}: {
  src: string | null | undefined;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);

  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-md bg-gradient-to-br from-[var(--accent)]/25 to-[var(--accent-2)]/25 ${className}`}
    >
      {src && !broken ? (
        // SeaweedFS URLs are plain http(s); next/image cannot optimise them.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="size-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="size-4 text-[var(--accent)]"
        >
          <path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14Z" />
        </svg>
      )}
    </span>
  );
}

/**
 * Sections and lessons as an accordion, used by the course page and by the
 * playlist beside the player.
 *
 * Each lesson links to its own watch page — the list itself never plays video.
 * The section that holds `activeLessonId` starts open, and a section keeps the
 * state the reader gave it after that.
 */
export function CurriculumAccordion({
  curriculum,
  canAccessContent,
  coverImageUrl,
  activeLessonId,
  hrefFor,
  title = "Curriculum",
  compact = false,
}: {
  curriculum: CurriculumView;
  canAccessContent: boolean;
  coverImageUrl?: string | null;
  /** Lesson of the watch page, highlighted in the list. */
  activeLessonId?: string | null;
  /** Where one lesson opens; gets the lesson row. */
  hrefFor: (lesson: LessonView) => string;
  title?: string;
  /** Tighter spacing for the playlist column. */
  compact?: boolean;
}) {
  const sections = curriculum.sections;

  const activeSection = sections.find((section) =>
    activeLessonId
      ? section.lessons.some((lesson) => lesson.id === activeLessonId)
      : false,
  );

  // `undefined` falls back to the section with the lesson being watched, then
  // to the first section; the reader's own choice wins after a click.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});

  function isOpen(section: SectionView, index: number): boolean {
    const choice = overrides[section.id];
    if (choice !== undefined) {
      return choice;
    }
    return activeSection ? activeSection.id === section.id : index === 0;
  }

  function toggle(section: SectionView, index: number) {
    setOverrides((current) => ({
      ...current,
      [section.id]: !isOpen(section, index),
    }));
  }

  return (
    <div className="min-w-0">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
          {title}
        </h2>
        <span className="text-xs text-[var(--muted)]">
          {curriculum.totalLessons} lessons
          {curriculum.totalDurationSeconds > 0
            ? ` · ${formatDuration(curriculum.totalDurationSeconds)}`
            : ""}
        </span>
      </div>

      {sections.length === 0 ? (
        <div
          className={`${cardCls} px-6 py-10 text-center text-sm text-[var(--muted)]`}
        >
          No lessons yet.
        </div>
      ) : (
        <div className="space-y-3">
          {sections.map((section, si) => {
            const open = isOpen(section, si);
            const panelId = `section-panel-${section.id}`;
            return (
              <div key={section.id} className={`${cardCls} overflow-hidden`}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => toggle(section, si)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--accent)]/5"
                >
                  <span className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[var(--accent)]">
                    {String(si + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-[family-name:var(--font-display)] font-bold">
                      {section.title}
                    </span>
                    <span className="text-xs text-[var(--muted)]">
                      {section.lessons.length} lesson
                      {section.lessons.length === 1 ? "" : "s"}
                    </span>
                  </span>
                  <Chevron open={open} />
                </button>

                {open ? (
                  <ul
                    id={panelId}
                    className="divide-y divide-[var(--line)] border-t border-[var(--line)]"
                  >
                    {section.lessons.map((lesson, li) => {
                      const playable = canPlayLesson(lesson);
                      const active = lesson.id === activeLessonId;
                      const row = (
                        <>
                          <LessonThumb
                            src={lesson.thumbnailUrl ?? coverImageUrl}
                            className={compact ? "h-8 w-14" : "h-9 w-16"}
                          />
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block truncate text-sm ${
                                active
                                  ? "font-bold text-[var(--accent)]"
                                  : "font-semibold"
                              }`}
                            >
                              {String(li + 1).padStart(2, "0")}. {lesson.title}
                            </span>
                            <span className="text-xs text-[var(--muted)]">
                              {formatMinutes(lesson.durationSeconds)}
                            </span>
                          </span>
                          {lesson.isPreview ? (
                            <span className="rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                              PREVIEW
                            </span>
                          ) : null}
                          {playable ? null : (
                            <span className={chipCls}>
                              {lesson.hasVideo && !canAccessContent
                                ? "locked"
                                : "no video"}
                            </span>
                          )}
                        </>
                      );

                      return (
                        <li key={lesson.id}>
                          {playable ? (
                            <Link
                              href={hrefFor(lesson)}
                              aria-current={active ? "true" : undefined}
                              className={`flex items-center gap-3 px-4 py-2.5 text-left transition hover:bg-[var(--accent)]/5 ${
                                active ? "bg-[var(--accent)]/10" : ""
                              }`}
                            >
                              {row}
                            </Link>
                          ) : (
                            <span
                              aria-disabled="true"
                              className="flex cursor-not-allowed items-center gap-3 px-4 py-2.5 text-left opacity-60"
                            >
                              {row}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
