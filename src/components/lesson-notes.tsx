"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { LessonNoteView } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dialog } from "@/components/dialog";
import { btn, cardCls, inputCls } from "@/lib/ui";

/** `5` -> `00:05`, `305` -> `05:05`, `3725` -> `01:02:05`. */
export function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/** One parsed timestamp found inside note text. */
export interface NoteTimestamp {
  /** Index in the body where the timestamp starts. */
  start: number;
  /** Index just past the timestamp. */
  end: number;
  /** Literal text as typed. */
  text: string;
  /** Playback position in seconds. */
  seconds: number;
}

/**
 * Finds `MM:SS` and `HH:MM:SS` timestamps in free text. Anything that is not a
 * valid clock reading (seconds or minutes ≥ 60) is left alone.
 */
export function parseTimestamps(body: string): NoteTimestamp[] {
  const found: NoteTimestamp[] = [];
  const pattern = /(?:^|[^\d:])((\d{1,2}):(\d{2})(?::(\d{2}))?)(?![\d:])/g;
  for (const match of body.matchAll(pattern)) {
    const literal = match[1];
    const first = Number(match[2]);
    const second = Number(match[3]);
    const third = match[4] === undefined ? null : Number(match[4]);
    const seconds = third === null ? first * 60 + second : first * 3600 + second * 60 + third;
    const invalid =
      second >= 60 || (third !== null && (third >= 60 || second >= 60));
    if (invalid) {
      continue;
    }
    const start = (match.index ?? 0) + match[0].indexOf(literal);
    found.push({ start, end: start + literal.length, text: literal, seconds });
  }
  return found;
}

/** A timestamp inside a note that seeks the player, or plain text. */
function TimestampLink({
  seconds,
  duration,
  onSeek,
  children,
}: {
  seconds: number;
  duration: number;
  onSeek: (seconds: number) => void;
  children: React.ReactNode;
}) {
  if (!Number.isFinite(duration) || duration <= 0 || seconds > duration) {
    return <>{children}</>;
  }
  return (
    <button
      type="button"
      onClick={() => onSeek(seconds)}
      title={`Jump to ${formatTimestamp(seconds)}`}
      className="rounded bg-[var(--accent)]/10 px-1 font-mono text-xs font-bold text-[var(--accent)] underline-offset-2 hover:underline"
    >
      {children}
    </button>
  );
}

/** Splits a note body into text and clickable in-range timestamps. */
function NoteBody({
  body,
  duration,
  onSeek,
}: {
  body: string;
  duration: number;
  onSeek: (seconds: number) => void;
}) {
  const stamps = parseTimestamps(body);
  if (stamps.length === 0) {
    return <>{body}</>;
  }
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  stamps.forEach((stamp, index) => {
    if (stamp.start > cursor) {
      parts.push(body.slice(cursor, stamp.start));
    }
    parts.push(
      <TimestampLink
        key={`${stamp.start}-${index}`}
        seconds={stamp.seconds}
        duration={duration}
        onSeek={onSeek}
      >
        {stamp.text}
      </TimestampLink>,
    );
    cursor = stamp.end;
  });
  if (cursor < body.length) {
    parts.push(body.slice(cursor));
  }
  return <>{parts}</>;
}

/** Shape of an exported notes file. */
interface NotesFile {
  app?: string;
  type?: string;
  version?: number;
  exportedAt?: string;
  notes?: Array<{ timeSeconds?: unknown; body?: unknown }>;
}

/** Reads and validates an exported notes file into import candidates. */
export function readNotesFile(raw: string): Array<{
  timeSeconds: number;
  body: string;
}> {
  const parsed = JSON.parse(raw) as NotesFile;
  if (parsed.type !== "lesson-notes" || !Array.isArray(parsed.notes)) {
    throw new Error("This file is not a MiCurso notes export.");
  }
  return parsed.notes
    .map((note) => ({
      timeSeconds: Math.max(0, Math.floor(Number(note.timeSeconds) || 0)),
      body: typeof note.body === "string" ? note.body.trim() : "",
    }))
    .filter((note) => note.body.length > 0);
}

/**
 * Private timestamped notes for one lesson.
 *
 * Only the enrolled learner sees this panel; the API returns just their own
 * rows. Capturing a time inserts it into the text box, typed timestamps jump
 * the player back, and notes can be edited, deleted, exported (selected) and
 * imported (selected) as a JSON file.
 */
export function LessonNotes({
  courseId,
  lessonId,
  lessonTitle,
  currentTime,
  duration,
  seekTo,
}: {
  courseId: string;
  lessonId: string;
  lessonTitle?: string;
  currentTime: number;
  duration: number;
  seekTo: (seconds: number) => void;
}) {
  const [notes, setNotes] = useState<LessonNoteView[] | null>(null);
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState("");
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [editError, setEditError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<
    Array<{ timeSeconds: number; body: string }>
  >([]);
  const [importSelected, setImportSelected] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await api.listNotes(courseId, lessonId);
        if (!cancelled) setNotes(rows);
      } catch {
        if (!cancelled) setNotes([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId, lessonId]);

  const sorted = notes ?? [];
  const allSelected = sorted.length > 0 && selected.size === sorted.length;

  function insertTime() {
    const stamp = formatTimestamp(currentTime);
    const textarea = textareaRef.current;
    if (!textarea) {
      setDraft((value) => `${value}${value ? " " : ""}${stamp} `);
      return;
    }
    const start = textarea.selectionStart ?? draft.length;
    const end = textarea.selectionEnd ?? draft.length;
    const before = draft.slice(0, start);
    const after = draft.slice(end);
    const spacerBefore = before.length > 0 && !/\s$/.test(before) ? " " : "";
    const spacerAfter = after.length > 0 && !/^\s/.test(after) ? " " : "";
    const next = `${before}${spacerBefore}${stamp}${spacerAfter}${after}`;
    setDraft(next);
    const caret = before.length + spacerBefore.length + stamp.length;
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(caret, caret);
    });
  }

  async function save() {
    const body = draft.trim();
    if (!body) {
      setDraftError("Write something before saving the note.");
      return;
    }
    setDraftError("");
    setSaving(true);
    try {
      const stamps = parseTimestamps(body).filter(
        (stamp) =>
          !Number.isFinite(duration) || duration <= 0 || stamp.seconds <= duration,
      );
      const timeSeconds = stamps.length > 0 ? stamps[0].seconds : Math.floor(currentTime);
      const created = await api.createNote(courseId, lessonId, body, timeSeconds);
      setNotes((current) => {
        const rows = current ?? [];
        if (rows.some((note) => note.id === created.id)) {
          toast.info("That note already exists on this lesson.");
          return rows;
        }
        return [...rows, created].sort(
          (a, b) => a.timeSeconds - b.timeSeconds,
        );
      });
      setDraft("");
      if (notes?.some((note) => note.id === created.id)) {
        return;
      }
      toast.success("Note saved.");
    } catch (err) {
      setDraftError(
        err instanceof ApiError ? err.message : "Could not save the note.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveEdit(note: LessonNoteView) {
    const body = editDraft.trim();
    if (!body) {
      setEditError("A note cannot be empty.");
      return;
    }
    setEditError("");
    setBusyId(note.id);
    try {
      const updated = await api.updateNote(courseId, lessonId, note.id, { body });
      setNotes((current) =>
        (current ?? [])
          .map((item) => (item.id === updated.id ? updated : item))
          .sort((a, b) => a.timeSeconds - b.timeSeconds),
      );
      setEditingId(null);
      toast.success("Note updated.");
    } catch (err) {
      setEditError(
        err instanceof ApiError ? err.message : "Could not update the note.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function remove(noteId: string) {
    setBusyId(noteId);
    try {
      await api.deleteNote(courseId, lessonId, noteId);
      setNotes((current) => (current ?? []).filter((note) => note.id !== noteId));
      setSelected((current) => {
        const next = new Set(current);
        next.delete(noteId);
        return next;
      });
      setDeleteId(null);
      toast.success("Note deleted.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not delete the note.",
      );
    } finally {
      setBusyId(null);
    }
  }

  function exportSelected() {
    const rows = sorted.filter((note) => selected.has(note.id));
    if (rows.length === 0) {
      return;
    }
    const payload = {
      app: "micurso",
      type: "lesson-notes",
      version: 1,
      exportedAt: new Date().toISOString(),
      courseId,
      lessonId,
      lessonTitle: lessonTitle ?? null,
      notes: rows.map((note) => ({
        timeSeconds: note.timeSeconds,
        body: note.body,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `micurso-notes-${lessonTitle ? slugify(lessonTitle) : lessonId}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`${rows.length} note${rows.length === 1 ? "" : "s"} exported.`);
  }

  async function chooseImportFile(file: File) {
    try {
      const rows = readNotesFile(await file.text());
      if (rows.length === 0) {
        toast.info("That file has no notes to import.");
        return;
      }
      setImportRows(rows);
      setImportSelected(new Set(rows.map((_, index) => index)));
      setImportOpen(true);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not read that notes file.",
      );
    } finally {
      if (fileRef.current) {
        fileRef.current.value = "";
      }
    }
  }

  async function confirmImport() {
    const rows = importRows.filter((_, index) => importSelected.has(index));
    if (rows.length === 0) {
      return;
    }
    setImporting(true);
    try {
      const result = await api.importNotes(courseId, lessonId, rows);
      setNotes(result.notes);
      setImportOpen(false);
      setImportRows([]);
      setImportSelected(new Set());
      toast.success(
        `${result.imported} imported${
          result.skipped > 0 ? `, ${result.skipped} already existed` : ""
        }.`,
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not import notes.",
      );
    } finally {
      setImporting(false);
    }
  }

  return (
    <section aria-label="Lesson notes" className={`${cardCls} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
          My notes
        </h2>
        <span className="text-xs text-[var(--muted)]">
          Private — only you can see these.
        </span>
      </div>

      <div className="mt-3">
        <textarea
          ref={textareaRef}
          className={`${inputCls} min-h-24 w-full resize-y px-3 py-2 text-sm`}
          placeholder="Write a note… Click “Insert current time” to drop the video position into it."
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setDraftError("");
          }}
          aria-label="New note"
          aria-invalid={draftError ? true : undefined}
        />
        {draftError ? (
          <p role="alert" className="mt-1.5 text-xs font-semibold text-red-500">
            {draftError}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={btn("secondary", "px-3 py-1.5 text-xs")}
            onClick={insertTime}
          >
            + Insert current time ({formatTimestamp(currentTime)})
          </button>
          <button
            type="button"
            className={btn("primary", "px-3 py-1.5 text-xs")}
            disabled={saving || !draft.trim()}
            onClick={() => void save()}
          >
            {saving ? "Saving…" : "Save note"}
          </button>
          <div className="ml-auto flex flex-wrap gap-2">
            <button
              type="button"
              className={btn("ghost", "px-3 py-1.5 text-xs")}
              onClick={() => fileRef.current?.click()}
            >
              Import…
            </button>
            <button
              type="button"
              className={btn("ghost", "px-3 py-1.5 text-xs")}
              disabled={selected.size === 0}
              onClick={exportSelected}
            >
              Export selected ({selected.size})
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void chooseImportFile(file);
              }
            }}
          />
        </div>
      </div>

      {notes === null ? (
        <div className="mt-4 h-20 animate-pulse rounded-xl bg-[var(--line)]/30" />
      ) : sorted.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--muted)]">
          No notes yet. Timestamps like 05:00 or 01:02:05 inside a note jump the
          video there.
        </p>
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={(event) =>
                  setSelected(
                    event.target.checked
                      ? new Set(sorted.map((note) => note.id))
                      : new Set(),
                  )
                }
                className="size-3.5 accent-[var(--accent)]"
              />
              Select all
            </label>
            <span>
              {sorted.length} note{sorted.length === 1 ? "" : "s"}
            </span>
          </div>
          <ul className="mt-2 space-y-2">
            {sorted.map((note) => (
              <li
                key={note.id}
                className="rounded-xl border border-[var(--line)] p-3"
              >
                {editingId === note.id ? (
                  <div>
                    <textarea
                      className={`${inputCls} min-h-20 w-full resize-y px-3 py-2 text-sm`}
                      value={editDraft}
                      onChange={(event) => {
                        setEditDraft(event.target.value);
                        setEditError("");
                      }}
                      aria-label="Edit note"
                      aria-invalid={editError ? true : undefined}
                    />
                    {editError ? (
                      <p
                        role="alert"
                        className="mt-1.5 text-xs font-semibold text-red-500"
                      >
                        {editError}
                      </p>
                    ) : null}
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        className={btn("primary", "px-3 py-1.5 text-xs")}
                        disabled={busyId === note.id || !editDraft.trim()}
                        onClick={() => void saveEdit(note)}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className={btn("secondary", "px-3 py-1.5 text-xs")}
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={selected.has(note.id)}
                        onChange={(event) =>
                          setSelected((current) => {
                            const next = new Set(current);
                            if (event.target.checked) {
                              next.add(note.id);
                            } else {
                              next.delete(note.id);
                            }
                            return next;
                          })
                        }
                        aria-label="Select note"
                        className="mt-1 size-3.5 accent-[var(--accent)]"
                      />
                      {Number.isFinite(duration) &&
                      duration > 0 &&
                      note.timeSeconds > duration ? (
                        <span className="shrink-0 rounded-md bg-[var(--line)]/40 px-2 py-0.5 font-mono text-xs font-bold text-[var(--muted)]">
                          {formatTimestamp(note.timeSeconds)}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => seekTo(note.timeSeconds)}
                          className="shrink-0 rounded-md bg-[var(--accent)]/12 px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)]/20"
                          title="Jump to this moment"
                        >
                          {formatTimestamp(note.timeSeconds)}
                        </button>
                      )}
                      <p className="min-w-0 flex-1 text-sm break-words whitespace-pre-wrap">
                        <NoteBody
                          body={note.body}
                          duration={duration}
                          onSeek={seekTo}
                        />
                      </p>
                    </div>
                    <div className="mt-2 flex justify-end gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        className="text-[var(--muted)] hover:text-[var(--accent)]"
                        onClick={() => {
                          setEditingId(note.id);
                          setEditDraft(note.body);
                          setEditError("");
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="text-red-500 hover:underline"
                        disabled={busyId === note.id}
                        onClick={() => setDeleteId(note.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete this note?"
        description="The note is removed from this lesson for good."
        confirmLabel="Delete"
        busy={busyId !== null}
        onConfirm={() => deleteId && void remove(deleteId)}
        onClose={() => setDeleteId(null)}
      />

      <Dialog
        open={importOpen}
        title="Import notes"
        onClose={() => setImportOpen(false)}
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--muted)]">
            Choose which notes from the file to add to this lesson. Notes whose
            text already exists are skipped automatically.
          </p>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={
                importRows.length > 0 &&
                importSelected.size === importRows.length
              }
              onChange={(event) =>
                setImportSelected(
                  event.target.checked
                    ? new Set(importRows.map((_, index) => index))
                    : new Set(),
                )
              }
              className="size-3.5 accent-[var(--accent)]"
            />
            Select all ({importRows.length})
          </label>
          <ul className="max-h-64 space-y-2 overflow-y-auto">
            {importRows.map((row, index) => (
              <li
                key={`${index}-${row.timeSeconds}`}
                className="flex items-start gap-2 rounded-lg border border-[var(--line)] p-2"
              >
                <input
                  type="checkbox"
                  checked={importSelected.has(index)}
                  onChange={(event) =>
                    setImportSelected((current) => {
                      const next = new Set(current);
                      if (event.target.checked) {
                        next.add(index);
                      } else {
                        next.delete(index);
                      }
                      return next;
                    })
                  }
                  className="mt-1 size-3.5 accent-[var(--accent)]"
                  aria-label="Select note to import"
                />
                <span className="shrink-0 rounded bg-[var(--accent)]/12 px-1.5 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                  {formatTimestamp(row.timeSeconds)}
                </span>
                <span className="min-w-0 flex-1 text-xs break-words whitespace-pre-wrap">
                  {row.body}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex gap-3">
            <button
              type="button"
              className={btn("secondary", "flex-1")}
              onClick={() => setImportOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={btn("primary", "flex-1")}
              disabled={importing || importSelected.size === 0}
              onClick={() => void confirmImport()}
            >
              {importing
                ? "Importing…"
                : `Import ${importSelected.size} note${importSelected.size === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}

/** Filesystem-safe fragment for the exported filename. */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}
