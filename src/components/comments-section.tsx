"use client";

import { useState } from "react";
import type { CommentAuthorView } from "@/lib/types";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { btn, cardCls, inputCls } from "@/lib/ui";

/** Shape shared by course and lesson comment views. */
export interface CommentItem {
  id: string;
  authorId: string;
  author: CommentAuthorView;
  body: string;
  createdAt: string;
}

function authorName(author: CommentAuthorView): string {
  return (
    [author.firstName, author.lastName].filter(Boolean).join(" ") ||
    author.username
  );
}

function CommentAvatar({ author }: { author: CommentAuthorView }) {
  if (author.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={author.avatarUrl}
        alt={`${authorName(author)} avatar`}
        className="size-9 rounded-full border border-[var(--line)] object-cover"
      />
    );
  }
  return (
    <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-xs font-extrabold text-[var(--on-accent)]">
      {authorName(author).slice(0, 1).toUpperCase()}
    </span>
  );
}

/**
 * Comments for a course or a lesson.
 *
 * The parent owns fetching and mutation; this component only renders the list,
 * the composer and the delete confirmation. `canComment` is false for anonymous
 * readers and for learners who are not allowed to write (for example a lesson
 * comment without an active enrollment); `disabledReason` explains why.
 */
export function CommentsSection({
  title = "Comments",
  items,
  loading,
  canComment,
  disabledReason,
  currentUserId,
  canModerate = false,
  placeholder = "Write a comment…",
  submitting = false,
  error,
  onSubmit,
  onDelete,
}: {
  title?: string;
  items: CommentItem[];
  loading?: boolean;
  canComment: boolean;
  disabledReason?: string;
  currentUserId?: string | null;
  canModerate?: boolean;
  placeholder?: string;
  submitting?: boolean;
  /** Form-level failure from the last post attempt, shown under the box. */
  error?: string;
  onSubmit: (body: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
}) {
  const [body, setBody] = useState("");
  const [pendingDelete, setPendingDelete] = useState<CommentItem | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text || submitting) {
      return;
    }
    await onSubmit(text);
    setBody("");
  }

  return (
    <section aria-label={title} className={`${cardCls} mt-8 p-6`}>
      <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
        {title} ({items.length})
      </h2>

      {canComment ? (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <textarea
            aria-label={placeholder}
            className={`${inputCls} min-h-24 resize-y`}
            placeholder={placeholder}
            maxLength={5000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            aria-invalid={error ? true : undefined}
          />
          {error ? (
            <p role="alert" className="text-xs font-semibold text-red-500">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end">
            <button
              type="submit"
              className={btn("primary")}
              disabled={submitting || body.trim().length === 0}
            >
              {submitting ? "Posting…" : "Post comment"}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-2 text-sm text-[var(--muted)]">
          {disabledReason ?? "Sign in to join the discussion."}
        </p>
      )}

      {loading ? (
        <div className="mt-6 h-24 animate-pulse rounded-xl bg-[var(--line)]/30" />
      ) : items.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--muted)]">
          No comments yet. Be the first to share your thoughts.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {items.map((comment) => {
            const mayDelete =
              canModerate || (currentUserId != null && comment.authorId === currentUserId);
            return (
              <li key={comment.id} className="flex gap-3 border-t border-[var(--line)] pt-4">
                <CommentAvatar author={comment.author} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold">{authorName(comment.author)}</span>
                    <span className="text-xs text-[var(--muted)]">
                      {new Date(comment.createdAt).toLocaleString()}
                    </span>
                  </p>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-[var(--muted)]">
                    {comment.body}
                  </p>
                </div>
                {mayDelete ? (
                  <button
                    type="button"
                    className="h-fit text-xs font-semibold text-red-500 hover:underline"
                    onClick={() => setPendingDelete(comment)}
                  >
                    Delete
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this comment?"
        description={
          pendingDelete ? (
            <>
              The comment from{" "}
              <strong>{authorName(pendingDelete.author)}</strong> will be
              permanently removed.
            </>
          ) : null
        }
        onConfirm={() => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (target) {
            void onDelete(target.id);
          }
        }}
        onClose={() => setPendingDelete(null)}
      />
    </section>
  );
}
