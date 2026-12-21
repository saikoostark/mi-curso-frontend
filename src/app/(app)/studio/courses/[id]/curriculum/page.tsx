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
import { ConfirmDialog } from "@/components/confirm-dialog";
import {
  UploadButton,
  uploadErrorMessage,
  uploadMediaFile,
} from "@/components/media-upload";
import { ImageUploadButton } from "@/components/image-upload-button";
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
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "section"; section: SectionView }
    | { kind: "lesson"; section: SectionView; lesson: LessonView }
    | null
  >(null);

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

  async function confirmDelete() {
    const target = pendingDelete;
    if (!target) {
      return;
    }
    setPendingDelete(null);
    if (target.kind === "section") {
      await act(
        () => api.deleteSection(courseId, target.section.id),
        "Section deleted.",
      );
      return;
    }
    await act(
      () => api.deleteLesson(courseId, target.section.id, target.lesson.id),
      "Lesson deleted.",
    );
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
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!newSectionTitle.trim()) {
            setNewSectionErrors({ title: "Enter a section title." });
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
        className="mt-8 max-w-md"
      >
        <Field label="New section title" error={newSectionErrors.title}>
          <div className="flex gap-3">
            <input
              className={inputCls}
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
          </div>
        </Field>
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
                      setPendingDelete({ kind: "section", section })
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
                          setPendingDelete({ kind: "lesson", section, lesson })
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
          onClose={() => {
            setDraft(null);
            // The video is saved as soon as it uploads, even if the dialog is
            // closed during transcoding, so refresh the list on close.
            void load();
          }}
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
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!renaming) {
              return;
            }
            if (!renameValue.trim()) {
              setRenameErrors({ title: "Enter a section title." });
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

      <ConfirmDialog
        open={pendingDelete !== null}
        title={
          pendingDelete?.kind === "section"
            ? "Delete this section?"
            : "Delete this lesson?"
        }
        description={
          pendingDelete?.kind === "section" ? (
            <>
              <strong>{pendingDelete.section.title}</strong> and every lesson
              inside it will be deleted. This cannot be undone.
            </>
          ) : pendingDelete?.kind === "lesson" ? (
            <>
              <strong>{pendingDelete.lesson.title}</strong> will be deleted from
              the curriculum. This cannot be undone.
            </>
          ) : null
        }
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}

function LessonDialog({
  courseId,
  sectionId,
  lesson,
  onClose,
  onSaved,
}: {
  courseId: string;
  sectionId: string;
  lesson: LessonView | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  // A new lesson is created as soon as a video finishes uploading, so the
  // dialog switches from "create" to "update" without losing the video.
  const [current, setCurrent] = useState<LessonView | null>(lesson);
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [description, setDescription] = useState(lesson?.description ?? "");
  /** Video uploaded in this dialog; null keeps the lesson's current video. */
  const [videoAsset, setVideoAsset] = useState<MediaAssetView | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState(lesson?.thumbnailUrl ?? "");
  const [attachments, setAttachments] = useState<LessonAttachmentView[]>(
    lesson?.attachments ?? [],
  );
  const [pendingAssets, setPendingAssets] = useState<MediaAssetView[]>([]);
  const [isPreview, setIsPreview] = useState(lesson?.isPreview ?? false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoStatus, setVideoStatus] = useState("");
  const [pendingAttachment, setPendingAttachment] = useState<
    LessonAttachmentView | null
  >(null);

  function lessonFrom(data: CurriculumView, id: string): LessonView | null {
    for (const section of data.sections) {
      const found = section.lessons.find((item) => item.id === id);
      if (found) {
        return found;
      }
    }
    return null;
  }

  /**
   * Binds an uploaded video to the lesson before transcoding finishes.
   *
   * A new lesson is created on the spot (with a placeholder title when the
   * form is still empty) so that closing the page mid-transcode cannot lose
   * the upload: the asset id is already persisted on the lesson.
   */
  async function persistVideo(asset: MediaAssetView): Promise<string> {
    if (current) {
      await api.updateLesson(courseId, sectionId, current.id, {
        videoAssetId: asset.id,
      });
      return current.id;
    }

    const created = await api.createLesson(courseId, sectionId, {
      title: title.trim() || "Untitled lesson",
      description: description || null,
      isPreview,
      videoAssetId: asset.id,
    });
    for (const pending of pendingAssets) {
      await api.attachLessonMedia(courseId, sectionId, created.id, pending.id);
    }
    setPendingAssets([]);
    setCurrent(created);
    setTitle(created.title);
    return created.id;
  }

  async function handleVideoUpload(file: File) {
    setVideoBusy(true);
    setVideoStatus("Uploading… 0%");
    try {
      let asset = await uploadMediaFile(file, (percent) =>
        setVideoStatus(`Uploading… ${percent}%`),
      );

      // Save the association now, not on form submit: transcoding is
      // asynchronous and may outlive this page.
      setVideoStatus("Saving…");
      const lessonId = await persistVideo(asset);
      setVideoAsset(asset);
      toast.success("Video uploaded and saved — transcoding continues.");

      setVideoStatus("Transcoding…");
      while (asset.status === "uploaded" || asset.status === "processing") {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        asset = await api.getMedia(asset.id);
      }
      if (asset.status !== "ready" || !asset.playbackUrl) {
        throw new Error(asset.errorMessage ?? "Transcoding failed.");
      }
      setVideoAsset(asset);
      if (asset.durationSeconds != null) {
        await api.updateLesson(courseId, sectionId, lessonId, {
          durationSeconds: asset.durationSeconds,
        });
      }
      toast.success("Video ready.");
    } catch (err) {
      toast.error(uploadErrorMessage(err));
    } finally {
      setVideoBusy(false);
      setVideoStatus("");
    }
  }

  async function addAttachment(asset: MediaAssetView) {
    if (!current) {
      setPendingAssets((prev) =>
        prev.some((item) => item.id === asset.id) ? prev : [...prev, asset],
      );
      return;
    }
    try {
      const data = await api.attachLessonMedia(
        courseId,
        sectionId,
        current.id,
        asset.id,
      );
      setAttachments(lessonFrom(data, current.id)?.attachments ?? []);
      toast.success("File attached.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not attach the file.",
      );
    }
  }

  async function detachAttachment(attachmentId: string) {
    if (!current) {
      return;
    }
    try {
      const data = await api.detachLessonMedia(
        courseId,
        sectionId,
        current.id,
        attachmentId,
      );
      setAttachments(lessonFrom(data, current.id)?.attachments ?? []);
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
      setErrors({ title: "Enter a lesson title." });
      return;
    }
    setBusy(true);
    // An old lesson keeps its video and length unless a new one was uploaded.
    const videoFields = {
      thumbnailUrl: thumbnailUrl || null,
      ...(videoAsset
        ? {
            videoAssetId: videoAsset.id,
            ...(videoAsset.durationSeconds != null
              ? { durationSeconds: videoAsset.durationSeconds }
              : {}),
          }
        : {}),
    };
    try {
      if (current) {
        await api.updateLesson(courseId, sectionId, current.id, {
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
      toast.success(current ? "Lesson updated." : "Lesson added.");
      onSaved();
    } catch (err) {
      setErrors(reportApiError(err, "Could not save lesson."));
      setBusy(false);
    }
  }

  return (
    <>
    <Dialog
      open
      title={current ? "Edit lesson" : "New lesson"}
      onClose={onClose}
    >
      <form onSubmit={save} noValidate className="space-y-4">
        <Field label="Title" error={errors.title}>
          <input
            className={inputCls}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors((prev) => ({ ...prev, title: "" }));
            }}
            aria-invalid={errors.title ? true : undefined}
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
            aria-invalid={errors.description ? true : undefined}
          />
        </Field>
        <Field label="Video">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-xs text-[var(--muted)]">
                {videoAsset
                  ? `${videoAsset.originalName} — ${videoAsset.status === "ready" ? "ready" : "processing"}`
                  : current?.hasVideo
                    ? "Current video is kept."
                    : "No video yet."}
              </span>
              <label
                className={`${btn("secondary", "cursor-pointer px-4 py-1.5 text-xs")} ${videoBusy ? "pointer-events-none opacity-60" : ""}`}
              >
                {videoBusy
                  ? videoStatus || "Uploading…"
                  : current?.hasVideo || videoAsset
                    ? "Replace video"
                    : "Upload video"}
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
            </div>
            {videoBusy ? (
              <p className="text-xs text-[var(--muted)]">
                The video is saved as soon as it uploads. Transcoding keeps
                running if you leave this page; reload to see it ready.
              </p>
            ) : null}
          </div>
        </Field>

        <Field label="Thumbnail (optional)">
          <div className="space-y-2">
            <ImageUploadButton
              value={thumbnailUrl || null}
              onChange={setThumbnailUrl}
              onRemove={() => setThumbnailUrl("")}
              aspectRatio={16 / 9}
              outputWidth={1280}
              outputHeight={720}
              title="Crop lesson thumbnail"
              hint="The player and the lesson list show this 16:9 image."
            />
            <p className="text-xs text-[var(--muted)]">
              Leave it empty and a thumbnail is made from the video.
            </p>
          </div>
        </Field>

        <Field label="Images and files">
          <div className="space-y-2">
            {attachments.length === 0 && pendingAssets.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                Slides, PDFs, images or any other file. Upload them here, one
                by one.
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
                      onClick={() => setPendingAttachment(attachment)}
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
            <UploadButton
              label="Upload file"
              onUploaded={(asset) => addAttachment(asset)}
            />
            {!current && pendingAssets.length > 0 ? (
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
          {busy ? "Saving…" : current ? "Save lesson" : "Add lesson"}
        </button>
      </form>
    </Dialog>

    <ConfirmDialog
      open={pendingAttachment !== null}
      title="Remove this file?"
      description={
        pendingAttachment ? (
          <>
            <strong>{pendingAttachment.name}</strong> will be detached from the
            lesson.
          </>
        ) : null
      }
      confirmLabel="Remove"
      onConfirm={() => {
        const target = pendingAttachment;
        setPendingAttachment(null);
        if (target) {
          void detachAttachment(target.id);
        }
      }}
      onClose={() => setPendingAttachment(null)}
    />
    </>
  );
}
