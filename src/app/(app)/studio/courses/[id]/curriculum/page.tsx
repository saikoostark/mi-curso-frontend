"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type {
  CurriculumView,
  LessonAttachmentView,
  LessonView,
  MediaAssetView,
  SectionView,
} from "@/lib/types";
import { Dialog } from "@/components/dialog";
import {
  UploadButton,
  uploadErrorMessage,
  uploadMediaFile,
} from "@/components/media-upload";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";
import { Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";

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
  const [newSectionErrors, setNewSectionErrors] = useState<FieldErrors>({});
  const [renameErrors, setRenameErrors] = useState<FieldErrors>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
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

  async function act(
    fn: () => Promise<unknown>,
    ok?: string,
    onFieldErrors?: (errors: FieldErrors) => void,
  ) {
    setBusy(true);
    try {
      await fn();
      if (ok) {
        toast.success(ok);
      }
      await load();
    } catch (err) {
      onFieldErrors?.(reportApiError(err, "Action failed."));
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

  /** Drops `fromId` onto `toId`, keeping the rest of the order intact. */
  async function moveSectionTo(fromId: string, toId: string) {
    if (!curriculum || fromId === toId) {
      return;
    }
    const ids = curriculum.sections.map((s) => s.id);
    const from = ids.indexOf(fromId);
    const to = ids.indexOf(toId);
    if (from < 0 || to < 0) {
      return;
    }
    ids.splice(to, 0, ...ids.splice(from, 1));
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
          setNewSectionErrors({});
          void act(
            () => api.createSection(courseId, { title: newSectionTitle.trim() }),
            "Section added.",
            setNewSectionErrors,
          );
        }}
        className="mt-8 flex gap-3"
      >
        <input
          className={`${inputCls} max-w-md`}
          placeholder="New section title…"
          value={newSectionTitle}
          onChange={(e) => {
            setNewSectionTitle(e.target.value);
            setNewSectionErrors({});
          }}
          aria-invalid={newSectionErrors.title ? true : undefined}
        />
        <button className={btn("primary")} disabled={busy}>
          Add section
        </button>
        {newSectionErrors.title ? (
          <p className="self-center text-xs font-semibold text-red-500">
            {newSectionErrors.title}
          </p>
        ) : null}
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
            <div
              key={section.id}
              onDragOver={(e) => {
                if (!draggingId || draggingId === section.id) {
                  return;
                }
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setDropTargetId(section.id);
              }}
              onDragLeave={() =>
                setDropTargetId((current) =>
                  current === section.id ? null : current,
                )
              }
              onDrop={(e) => {
                e.preventDefault();
                const fromId =
                  draggingId || e.dataTransfer.getData("text/plain");
                setDraggingId(null);
                setDropTargetId(null);
                if (fromId) {
                  void moveSectionTo(fromId, section.id);
                }
              }}
              className={`${cardCls} p-6 transition ${
                draggingId === section.id ? "opacity-50" : ""
              } ${
                dropTargetId === section.id
                  ? "ring-2 ring-[var(--accent)]"
                  : ""
              }`}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(section.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", section.id);
                  }}
                  onDragEnd={() => {
                    setDraggingId(null);
                    setDropTargetId(null);
                  }}
                  title="Drag to reorder"
                  aria-label={`Reorder ${section.title}`}
                  className="cursor-grab select-none px-1 text-lg leading-none text-[var(--muted)] active:cursor-grabbing"
                >
                  ⠿
                </span>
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
                      {lesson.hasVideo ? null : (
                        <span className="text-xs text-amber-500">no video</span>
                      )}
                      {lesson.attachments?.length > 0 ? (
                        <span className="text-xs text-[var(--muted)]">
                          {lesson.attachments.length} file
                          {lesson.attachments.length === 1 ? "" : "s"}
                        </span>
                      ) : null}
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
              setRenameErrors,
            );
          }}
          className="space-y-4"
        >
          <Field label="Section title" error={renameErrors.title}>
            <input
              className={inputCls}
              value={renameValue}
              onChange={(e) => {
                setRenameValue(e.target.value);
                setRenameErrors({});
              }}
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
  const [assetId, setAssetId] = useState(lesson?.videoAssetId ?? "");
  const [uploadedVideos, setUploadedVideos] = useState<MediaAssetView[]>([]);
  const [attachments, setAttachments] = useState<LessonAttachmentView[]>(
    lesson?.attachments ?? [],
  );
  const [pendingAssets, setPendingAssets] = useState<MediaAssetView[]>([]);
  const [fileLibrary, setFileLibrary] = useState<MediaAssetView[]>([]);
  const [libraryPick, setLibraryPick] = useState("");
  const [isPreview, setIsPreview] = useState(lesson?.isPreview ?? false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoStatus, setVideoStatus] = useState("");

  // The prop arrives once the studio loads the library; uploads join it here.
  const library = [
    ...uploadedVideos,
    ...videos.filter(
      (video) => !uploadedVideos.some((item) => item.id === video.id),
    ),
  ];

  // The library picker is a shortcut; uploading directly works without it.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listMedia({ limit: 100 });
        if (!cancelled) {
          setFileLibrary(
            data.page.filter(
              (asset) => asset.status === "ready" && asset.kind !== "video",
            ),
          );
        }
      } catch {
        if (!cancelled) {
          setFileLibrary([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function lessonFrom(data: CurriculumView, id: string): LessonView | null {
    for (const section of data.sections) {
      const found = section.lessons.find((item) => item.id === id);
      if (found) {
        return found;
      }
    }
    return null;
  }

  async function handleVideoUpload(file: File) {
    setVideoBusy(true);
    setVideoStatus("Uploading… 0%");
    try {
      let asset = await uploadMediaFile(file, (percent) =>
        setVideoStatus(`Uploading… ${percent}%`),
      );
      setVideoStatus("Transcoding…");
      while (asset.status === "uploaded" || asset.status === "processing") {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        asset = await api.getMedia(asset.id);
      }
      if (asset.status !== "ready" || !asset.playbackUrl) {
        throw new Error(asset.errorMessage ?? "Transcoding failed.");
      }
      setUploadedVideos((prev) => [
        asset,
        ...prev.filter((a) => a.id !== asset.id),
      ]);
      setAssetId(asset.id);
      toast.success("Video ready — it will be saved with the lesson.");
    } catch (err) {
      toast.error(uploadErrorMessage(err));
    } finally {
      setVideoBusy(false);
      setVideoStatus("");
    }
  }

  async function addAttachment(asset: MediaAssetView) {
    if (!lesson) {
      setPendingAssets((prev) =>
        prev.some((item) => item.id === asset.id) ? prev : [...prev, asset],
      );
      return;
    }
    try {
      const data = await api.attachLessonMedia(
        courseId,
        sectionId,
        lesson.id,
        asset.id,
      );
      setAttachments(lessonFrom(data, lesson.id)?.attachments ?? []);
      toast.success("File attached.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not attach the file.",
      );
    }
  }

  async function detachAttachment(attachmentId: string) {
    if (!lesson) {
      return;
    }
    try {
      const data = await api.detachLessonMedia(
        courseId,
        sectionId,
        lesson.id,
        attachmentId,
      );
      setAttachments(lessonFrom(data, lesson.id)?.attachments ?? []);
      toast.success("Attachment removed.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not remove the file.",
      );
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }
    setBusy(true);
    const chosen = library.find((v) => v.id === assetId);
    const videoFields = assetId
      ? {
          videoAssetId: assetId,
          durationSeconds: chosen?.durationSeconds ?? null,
        }
      : {};
    try {
      if (lesson) {
        await api.updateLesson(courseId, sectionId, lesson.id, {
          title: title.trim(),
          description: description || null,
          isPreview,
          ...videoFields,
        });
      } else {
        const created = await api.createLesson(courseId, sectionId, {
          title: title.trim(),
          description: description || null,
          isPreview,
          ...videoFields,
        });
        for (const asset of pendingAssets) {
          await api.attachLessonMedia(
            courseId,
            sectionId,
            created.id,
            asset.id,
          );
        }
      }
      toast.success(lesson ? "Lesson updated." : "Lesson added.");
      onSaved();
    } catch (err) {
      setErrors(reportApiError(err, "Could not save lesson."));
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
        <Field label="Title" error={errors.title}>
          <input
            className={inputCls}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((prev) => ({ ...prev, title: "" }));
            }}
            required
          />
        </Field>
        <Field label="Description" error={errors.description}>
          <textarea
            className={`${inputCls} min-h-20`}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setErrors((prev) => ({ ...prev, description: "" }));
            }}
          />
        </Field>
        <Field label="Video">
          <div className="space-y-2">
            <select
              className={inputCls}
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              disabled={videoBusy}
            >
              <option value="">
                {lesson?.videoUrl ? "Keep current video" : "— no video yet —"}
              </option>
              {library.map((video) => (
                <option key={video.id} value={video.id}>
                  {video.originalName}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`${btn("secondary", "cursor-pointer px-4 py-1.5 text-xs")} ${videoBusy ? "pointer-events-none opacity-60" : ""}`}
              >
                {videoBusy ? videoStatus || "Uploading…" : "Upload video"}
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  disabled={videoBusy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handleVideoUpload(file);
                    }
                    e.target.value = "";
                  }}
                />
              </label>
              <span className="text-xs text-[var(--muted)]">
                Uploads stay here until transcoding finishes.
              </span>
            </div>
            {videoBusy ? (
              <p className="text-xs text-[var(--muted)]">
                Keep this dialog open while the video is processed.
              </p>
            ) : null}
          </div>
        </Field>

        <Field label="Images and files">
          <div className="space-y-2">
            {attachments.length === 0 && pendingAssets.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                Slides, PDFs, images or any other file. Upload one here or
                attach something already in your library.
              </p>
            ) : (
              <ul className="space-y-1">
                {attachments.map((attachment) => (
                  <li
                    key={attachment.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs"
                  >
                    <span className="truncate">{attachment.name}</span>
                    <button
                      type="button"
                      className="shrink-0 text-red-500"
                      onClick={() => void detachAttachment(attachment.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
                {pendingAssets.map((asset) => (
                  <li
                    key={asset.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--line)] px-3 py-1.5 text-xs opacity-80"
                  >
                    <span className="truncate">{asset.originalName}</span>
                    <button
                      type="button"
                      className="shrink-0 text-red-500"
                      onClick={() =>
                        setPendingAssets((prev) =>
                          prev.filter((item) => item.id !== asset.id),
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <UploadButton
                label="Upload file"
                onUploaded={(asset) => addAttachment(asset)}
              />
              {fileLibrary.length > 0 ? (
                <>
                  <select
                    className={`${inputCls} w-auto max-w-[220px]`}
                    value={libraryPick}
                    onChange={(e) => setLibraryPick(e.target.value)}
                  >
                    <option value="">From library…</option>
                    {fileLibrary.map((asset) => (
                      <option key={asset.id} value={asset.id}>
                        {asset.originalName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={btn("secondary", "px-3 py-1.5 text-xs")}
                    disabled={!libraryPick}
                    onClick={() => {
                      const asset = fileLibrary.find(
                        (item) => item.id === libraryPick,
                      );
                      if (asset) {
                        void addAttachment(asset);
                      }
                      setLibraryPick("");
                    }}
                  >
                    Add
                  </button>
                </>
              ) : null}
            </div>
            {!lesson && pendingAssets.length > 0 ? (
              <p className="text-xs text-[var(--muted)]">
                These attach automatically when you save the lesson.
              </p>
            ) : null}
          </div>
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
