"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type {
  CurriculumView,
  LessonView,
  MediaAssetView,
  SectionView,
} from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { Field } from "@/lib/ui";

interface LessonDraft {
  sectionId: string;
  lesson: LessonView | null;
}

export default function CurriculumPage() {
  const params = useParams<{ id: string }>();
  const courseId = params.id;
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<LessonDraft | null>(null);
  const [renaming, setRenaming] = useState<SectionView | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [videos, setVideos] = useState<MediaAssetView[] | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.getCurriculum(courseId);
      setCurriculum(data);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not load curriculum.",
      );
      setCurriculum({ courseId, sections: [], totalLessons: 0, totalDurationSeconds: 0 });
    }
  }, [courseId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.getCurriculum(courseId);
        if (!cancelled) {
          setCurriculum(data);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load curriculum.",
          );
          setCurriculum({
            courseId,
            sections: [],
            totalLessons: 0,
            totalDurationSeconds: 0,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  async function act(fn: () => Promise<unknown>, ok?: string) {
    setBusy(true);
    try {
      await fn();
      if (ok) {
        toast.success(ok);
      }
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  async function moveSection(section: SectionView, dir: -1 | 1) {
    if (!curriculum) {
      return;
    }
    const ids = curriculum.sections.map((s) => s.id);
    const from = ids.indexOf(section.id);
    const to = from + dir;
    if (to < 0 || to >= ids.length) {
      return;
    }
    [ids[from], ids[to]] = [ids[to], ids[from]];
    await act(() => api.reorderSections(courseId, ids));
  }

  async function moveLesson(
    section: SectionView,
    lesson: LessonView,
    dir: -1 | 1,
  ) {
    const ids = section.lessons.map((l) => l.id);
    const from = ids.indexOf(lesson.id);
    const to = from + dir;
    if (to < 0 || to >= ids.length) {
      return;
    }
    [ids[from], ids[to]] = [ids[to], ids[from]];
    await act(() => api.reorderLessons(courseId, section.id, ids));
  }

  function openLesson(sectionId: string, lesson: LessonView | null) {
    setDraft({ sectionId, lesson });
    if (videos === null) {
      void (async () => {
        try {
          const data = await api.listMedia({ kind: "video", limit: 100 });
          setVideos(
            data.page.filter(
              (asset) => asset.status === "ready" && asset.playbackUrl,
            ),
          );
        } catch {
          setVideos([]);
        }
      })();
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            href={`/studio/courses/${courseId}`}
            className="text-sm text-[var(--muted)] hover:text-[var(--accent)]"
          >
            ← Course settings
          </Link>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Curriculum
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {curriculum
              ? `${curriculum.sections.length} sections · ${curriculum.totalLessons} lessons`
              : "Loading…"}
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newSectionTitle.trim()) {
            return;
          }
          setNewSectionTitle("");
          void act(
            () => api.createSection(courseId, { title: newSectionTitle.trim() }),
            "Section added.",
          );
        }}
        className="mt-8 flex gap-3"
      >
        <input
          className={`${inputCls} max-w-md`}
          placeholder="New section title…"
          value={newSectionTitle}
          onChange={(e) => setNewSectionTitle(e.target.value)}
        />
        <button className={btn("primary")} disabled={busy}>
          Add section
        </button>
      </form>

      {curriculum === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : curriculum.sections.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-14 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            Empty syllabus
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Add a section above, then fill it with lessons.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {curriculum.sections.map((section, si) => (
            <div key={section.id} className={`${cardCls} p-6`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className={chipCls}>
                  Section {String(si + 1).padStart(2, "0")}
                </span>
                <strong className="font-[family-name:var(--font-display)] text-lg flex-1">
                  {section.title}
                </strong>
                <div className="flex gap-1 text-xs">
                  <button
                    className={btn("ghost", "px-2 py-1")}
                    disabled={busy || si === 0}
                    onClick={() => void moveSection(section, -1)}
                  >
                    ↑
                  </button>
                  <button
                    className={btn("ghost", "px-2 py-1")}
                    disabled={busy || si === curriculum.sections.length - 1}
                    onClick={() => void moveSection(section, 1)}
                  >
                    ↓
                  </button>
                  <button
                    className={btn("ghost", "px-2 py-1")}
                    disabled={busy}
                    onClick={() => {
                      setRenaming(section);
                      setRenameValue(section.title);
                    }}
                  >
                    Rename
                  </button>
                  <button
                    className={btn("ghost", "px-2 py-1 text-red-500")}
                    disabled={busy}
                    onClick={() =>
                      void act(
                        () => api.deleteSection(courseId, section.id),
                        "Section deleted.",
                      )
                    }
                  >
                    Delete
                  </button>
                </div>
              </div>

              <ul className="mt-4 divide-y divide-[var(--line)]">
                {section.lessons.map((lesson, li) => (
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
                      {lesson.videoUrl ? null : (
                        <span className="text-xs text-amber-500">no video</span>
                      )}
                    </span>
                    <span className="flex items-center gap-1 text-xs">
                      <button
                        className={btn("ghost", "px-2 py-1")}
                        disabled={busy || li === 0}
                        onClick={() => void moveLesson(section, lesson, -1)}
                      >
                        ↑
                      </button>
                      <button
                        className={btn("ghost", "px-2 py-1")}
                        disabled={busy || li === section.lessons.length - 1}
                        onClick={() =>
                          void moveLesson(section, lesson, 1)
                        }
                      >
                        ↓
                      </button>
                      <button
                        className={btn("ghost", "px-2 py-1")}
                        onClick={() => openLesson(section.id, lesson)}
                      >
                        Edit
                      </button>
                      <button
                        className={btn("ghost", "px-2 py-1 text-red-500")}
                        disabled={busy}
                        onClick={() =>
                          void act(
                            () =>
                              api.deleteLesson(
                                courseId,
                                section.id,
                                lesson.id,
                              ),
                            "Lesson deleted.",
                          )
                        }
                      >
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>

              <button
                className={btn("secondary", "mt-4 px-4 py-1.5 text-xs")}
                onClick={() => openLesson(section.id, null)}
              >
                + Add lesson
              </button>
            </div>
          ))}
        </div>
      )}

      {draft ? (
        <LessonDialog
          courseId={courseId}
          sectionId={draft.sectionId}
          lesson={draft.lesson}
          videos={videos ?? []}
          onClose={() => setDraft(null)}
          onSaved={() => {
            setDraft(null);
            void load();
          }}
        />
      ) : null}

      <Dialog
        open={renaming !== null}
        title="Rename section"
        onClose={() => setRenaming(null)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!renameValue.trim() || !renaming) {
              return;
            }
            setRenaming(null);
            void act(
              () =>
                api.updateSection(courseId, renaming.id, {
                  title: renameValue.trim(),
                }),
              "Section renamed.",
            );
          }}
          className="space-y-4"
        >
          <Field label="Section title">
            <input
              className={inputCls}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              required
            />
          </Field>
          <button className={btn("primary", "w-full")}>Save</button>
        </form>
      </Dialog>
    </div>
  );
}

function LessonDialog({
  courseId,
  sectionId,
  lesson,
  videos,
  onClose,
  onSaved,
}: {
  courseId: string;
  sectionId: string;
  lesson: LessonView | null;
  videos: MediaAssetView[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [description, setDescription] = useState(lesson?.description ?? "");
  const [assetId, setAssetId] = useState("");
  const [isPreview, setIsPreview] = useState(lesson?.isPreview ?? false);
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }
    setBusy(true);
    const chosen = videos.find((v) => v.id === assetId);
    const videoUrl = chosen?.playbackUrl ?? null;
    const durationSeconds = chosen?.durationSeconds ?? null;
    try {
      if (lesson) {
        await api.updateLesson(courseId, sectionId, lesson.id, {
          title: title.trim(),
          description: description || null,
          isPreview,
          ...(assetId ? { videoUrl, durationSeconds } : {}),
        });
      } else {
        await api.createLesson(courseId, sectionId, {
          title: title.trim(),
          description: description || null,
          isPreview,
          ...(assetId ? { videoUrl, durationSeconds } : {}),
        });
      }
      toast.success(lesson ? "Lesson updated." : "Lesson added.");
      onSaved();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not save lesson.",
      );
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      title={lesson ? "Edit lesson" : "New lesson"}
      onClose={onClose}
    >
      <form onSubmit={save} className="space-y-4">
        <Field label="Title">
          <input
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </Field>
        <Field label="Description">
          <textarea
            className={`${inputCls} min-h-20`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <Field label="Video from media library">
          <select
            className={inputCls}
            value={assetId}
            onChange={(e) => setAssetId(e.target.value)}
          >
            <option value="">
              {lesson?.videoUrl
                ? "Keep current video"
                : "— no video yet —"}
            </option>
            {videos.map((video) => (
              <option key={video.id} value={video.id}>
                {video.originalName}
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            className="accent-[var(--accent)]"
            checked={isPreview}
            onChange={(e) => setIsPreview(e.target.checked)}
          />
          Free preview (visible before enrolling)
        </label>
        <button className={btn("primary", "w-full")} disabled={busy}>
          {busy ? "Saving…" : lesson ? "Save lesson" : "Add lesson"}
        </button>
      </form>
    </Dialog>
  );
}
