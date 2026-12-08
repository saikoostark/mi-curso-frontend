"use client";

import Link from "next/link";
import { useState } from "react";
import type {
  CurriculumView,
  LessonAttachmentView,
  LessonView,
} from "@/lib/types";
import { HlsPlayer, type HlsPlayerLayout } from "@/components/hls-player";
import {
  CurriculumAccordion,
  formatMinutes,
} from "@/components/curriculum-accordion";
import { cardCls } from "@/lib/ui";

/** `localStorage` key that remembers the reader's layout choice. */
const LAYOUT_STORAGE_KEY = "micurso-course-layout";

/** Saved layout, or `split` when nothing is stored yet. */
function readSavedLayout(): HlsPlayerLayout {
  if (typeof window === "undefined") {
    return "split";
  }
  try {
    return window.localStorage.getItem(LAYOUT_STORAGE_KEY) === "stage"
      ? "stage"
      : "split";
  } catch {
    return "split";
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

/**
 * The video watching page: one lesson in the player, the rest of the course as
 * a playlist beside it (or below it in the `stage` layout).
 *
 * The playlist always opens the section of the lesson being watched and marks
 * that row. The layout button in the player control bar swaps between the two
 * arrangements and the choice is remembered per browser.
 */
export function LessonWatch({
  lesson,
  curriculum,
  backHref,
  courseTitle,
  coverImageUrl,
  canAccessContent,
  hrefFor,
}: {
  lesson: LessonView;
  curriculum: CurriculumView;
  backHref: string;
  courseTitle: string;
  coverImageUrl?: string | null;
  canAccessContent: boolean;
  hrefFor: (lesson: LessonView) => string;
}) {
  const [layout, setLayout] = useState<HlsPlayerLayout>(readSavedLayout);

  function chooseLayout(next: HlsPlayerLayout) {
    setLayout(next);
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    } catch {
      /* non-fatal */
    }
  }

  return (
    <div>
      <Link
        href={backHref}
        className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
      >
        ← {courseTitle}
      </Link>

      <div
        className={`mt-4 grid items-start gap-6 ${
          layout === "split" ? "xl:grid-cols-[minmax(0,1fr)_380px]" : ""
        }`}
      >
        <section aria-label="Lesson player" className="min-w-0 space-y-4">
          <HlsPlayer
            src={lesson.videoUrl ?? ""}
            title={lesson.title}
            layout={layout}
            onToggleLayout={() =>
              chooseLayout(layout === "split" ? "stage" : "split")
            }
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
        </section>

        <aside
          aria-label="Playlist"
          className={
            layout === "split"
              ? "min-w-0"
              : "min-w-0 xl:mx-auto xl:w-full xl:max-w-4xl"
          }
        >
          <CurriculumAccordion
            curriculum={curriculum}
            canAccessContent={canAccessContent}
            coverImageUrl={coverImageUrl}
            activeLessonId={lesson.id}
            hrefFor={hrefFor}
            title="Playlist"
            compact
          />
        </aside>
      </div>
    </div>
  );
}
