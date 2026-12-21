"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { LessonCommentView } from "@/lib/types";
import { CommentsSection } from "@/components/comments-section";

/**
 * Comments for one lesson.
 *
 * Reading is public. Writing requires an active enrollment in the lesson's
 * course, so the composer is replaced by an explanation for everyone else.
 */
export function LessonComments({
  courseId,
  lessonId,
  canComment,
  currentUserId,
  canModerate,
}: {
  courseId: string;
  lessonId: string;
  canComment: boolean;
  currentUserId?: string | null;
  canModerate?: boolean;
}) {
  const [comments, setComments] = useState<LessonCommentView[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const page = await api.listLessonComments(courseId, lessonId, 1, 100);
        if (!cancelled) {
          setComments(page.page);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load comments.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courseId, lessonId]);

  async function submitComment(body: string) {
    setSubmitting(true);
    setPostError(null);
    try {
      const created = await api.createLessonComment(courseId, lessonId, body);
      setComments((current) => [created, ...current]);
      toast.success("Comment posted.");
    } catch (err) {
      setPostError(
        err instanceof ApiError ? err.message : "Could not post the comment.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteComment(commentId: string) {
    try {
      await api.deleteLessonComment(courseId, lessonId, commentId);
      setComments((current) => current.filter((item) => item.id !== commentId));
      toast.success("Comment deleted.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    }
  }

  return (
    <CommentsSection
      title="Lesson comments"
      items={comments}
      loading={loading}
      canComment={canComment}
      disabledReason="Only students enrolled in this course can comment on its lessons."
      currentUserId={currentUserId}
      canModerate={canModerate}
      placeholder="Ask a question or share a note about this lesson…"
      submitting={submitting}
      error={postError ?? undefined}
      onSubmit={submitComment}
      onDelete={deleteComment}
    />
  );
}
