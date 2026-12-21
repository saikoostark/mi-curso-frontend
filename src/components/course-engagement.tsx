"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type {
  CourseCommentView,
  RatingSummaryView,
} from "@/lib/types";
import { CommentsSection } from "@/components/comments-section";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { StarRating } from "@/components/star-rating";
import { cardCls } from "@/lib/ui";

/**
 * Ratings plus comments for one course.
 *
 * Everyone who can read the course sees the aggregate rating and every
 * comment. Enrolled learners get the star input; any authenticated account may
 * post a comment. The course owner and superusers may delete any comment,
 * everyone else only their own.
 */
export function CourseEngagement({
  courseId,
  canComment,
  canRate,
  rateDisabledReason,
  currentUserId,
  canModerate,
}: {
  courseId: string;
  canComment: boolean;
  canRate: boolean;
  rateDisabledReason?: string;
  currentUserId?: string | null;
  canModerate?: boolean;
}) {
  const [rating, setRating] = useState<RatingSummaryView | null>(null);
  const [comments, setComments] = useState<CourseCommentView[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [confirmRemoveRating, setConfirmRemoveRating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [summary, page] = await Promise.all([
          api.getCourseRating(courseId),
          api.listCourseComments(courseId, 1, 100),
        ]);
        if (!cancelled) {
          setRating(summary);
          setComments(page.page);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load ratings and comments.",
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
  }, [courseId]);

  async function submitComment(body: string) {
    setSubmitting(true);
    setPostError(null);
    try {
      const created = await api.createCourseComment(courseId, body);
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
      await api.deleteCourseComment(courseId, commentId);
      setComments((current) => current.filter((item) => item.id !== commentId));
      toast.success("Comment deleted.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    }
  }

  async function chooseRating(value: number) {
    setRatingBusy(true);
    try {
      const summary = await api.rateCourse(courseId, value);
      setRating(summary);
      toast.success("Rating saved.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Rating failed.");
    } finally {
      setRatingBusy(false);
    }
  }

  async function removeRating() {
    setRatingBusy(true);
    try {
      const summary = await api.deleteCourseRating(courseId);
      setRating(summary);
      setConfirmRemoveRating(false);
      toast.success("Rating removed.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not remove.");
    } finally {
      setRatingBusy(false);
    }
  }

  const distribution = rating?.distribution ?? {};
  // Half-star buckets, high to low, so 4.5 and 4 are separate rows.
  const buckets = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5];
  const maxBucket = Math.max(
    1,
    ...buckets.map((star) => Number(distribution[String(star)] ?? 0)),
  );

  return (
    <div>
      <section aria-label="Course rating" className={`${cardCls} mt-8 p-6`}>
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
          Rating
        </h2>

        {loading ? (
          <div className="mt-4 h-24 animate-pulse rounded-xl bg-[var(--line)]/30" />
        ) : (
          <div className="mt-4 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
            <div className="text-center sm:text-left">
              <p className="font-[family-name:var(--font-display)] text-4xl font-extrabold">
                {rating?.averageRating == null
                  ? "—"
                  : rating.averageRating.toFixed(1)}
              </p>
              <StarRating value={rating?.averageRating ?? 0} />
              <p className="mt-1 text-xs text-[var(--muted)]">
                {rating?.ratingCount ?? 0} rating
                {(rating?.ratingCount ?? 0) === 1 ? "" : "s"}
              </p>
            </div>

            <ul className="space-y-1.5">
              {buckets.map((star) => {
                const count = Number(distribution[String(star)] ?? 0);
                return (
                  <li key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 shrink-0 text-[var(--muted)]">
                      {star}★
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--line)]">
                      <span
                        className="block h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]"
                        style={{ width: `${(count / maxBucket) * 100}%` }}
                      />
                    </span>
                    <span className="w-6 shrink-0 text-right tabular-nums text-[var(--muted)]">
                      {count}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {!loading ? (
          <div className="mt-5 border-t border-[var(--line)] pt-5">
            {canRate ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold">Your rating:</span>
                <StarRating
                  value={rating?.mine?.rating ?? 0}
                  onChange={(value) => void chooseRating(value)}
                />
                {ratingBusy ? (
                  <span className="text-xs text-[var(--muted)]">Saving…</span>
                ) : null}
                {rating?.mine ? (
                  <button
                    type="button"
                    className="text-xs font-semibold text-red-500 hover:underline"
                    disabled={ratingBusy}
                    onClick={() => setConfirmRemoveRating(true)}
                  >
                    Remove my rating
                  </button>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">
                {rateDisabledReason ?? "Enroll in this course to rate it."}
              </p>
            )}
          </div>
        ) : null}
      </section>

      <CommentsSection
        title="Course comments"
        items={comments}
        loading={loading}
        canComment={canComment}
        disabledReason="Sign in to comment on this course."
        currentUserId={currentUserId}
        canModerate={canModerate}
        placeholder="Share your thoughts about this course…"
        submitting={submitting}
        error={postError ?? undefined}
        onSubmit={submitComment}
        onDelete={deleteComment}
      />

      <ConfirmDialog
        open={confirmRemoveRating}
        title="Remove your rating?"
        description="Your stars will be removed from this course's average."
        confirmLabel="Remove"
        busy={ratingBusy}
        onConfirm={() => void removeRating()}
        onClose={() => setConfirmRemoveRating(false)}
      />
    </div>
  );
}
