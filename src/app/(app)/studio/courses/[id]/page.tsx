"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CourseStatus, CourseView } from "@/lib/types";
import {
  CourseFields,
  EMPTY_COURSE,
  coursePriceCents,
  type CourseFormValue,
} from "@/components/course-fields";
import { Dialog } from "@/components/dialog";
import { CourseCoupons } from "@/components/course-coupons";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { btn, cardCls, chipCls } from "@/lib/ui";
import { centsToDollars } from "@/lib/course";

export default function EditCoursePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [course, setCourse] = useState<CourseView | null>(null);
  const [value, setValue] = useState<CourseFormValue>(EMPTY_COURSE);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  function update(next: CourseFormValue) {
    setValue(next);
    if (Object.keys(errors).length > 0) {
      setErrors({});
    }
  }
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.getCourse(params.id);
        if (!cancelled) {
          setCourse(data);
          setValue({
            title: data.title,
            slug: data.slug,
            description: data.description ?? "",
            coverImageUrl: data.coverImageUrl,
            priceDollars: centsToDollars(data.priceCents),
            visibility: data.visibility,
            catalogIds: data.catalogs.map((c) => c.id),
          });
        }
      } catch {
        if (!cancelled) {
          toast.error("Course not found (or it belongs to another author).");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  async function save(event?: React.FormEvent) {
    event?.preventDefault();
    const priceCents = coursePriceCents(value);
    if (priceCents === null) {
      setErrors({
        priceDollars: "Price must look like 0, 19 or 49.00.",
      });
      return;
    }
    setBusy(true);
    try {
      const updated = await api.updateCourse(params.id, {
        title: value.title,
        slug: value.slug,
        description: value.description || null,
        coverImageUrl: value.coverImageUrl,
        priceCents,
        visibility: value.visibility,
        catalogIds: value.catalogIds,
      });
      setCourse(updated);
      toast.success("Saved.");
    } catch (err) {
      setErrors(
        reportApiError(err, "Save failed.", { priceCents: "priceDollars" }),
      );
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(status: CourseStatus) {
    setBusy(true);
    try {
      const updated = await api.updateCourse(params.id, { status });
      setCourse(updated);
      toast.success(`Course ${status}.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.deleteCourse(params.id);
      toast.success("Course deleted.");
      router.replace("/studio/courses");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
      setBusy(false);
    }
  }

  if (!course) {
    return <div className={`${cardCls} h-72 animate-pulse opacity-60`} />;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          Edit course
        </h1>
        <span className={chipCls}>{course.status}</span>
      </div>

      <form onSubmit={save} noValidate className={`${cardCls} mt-8 p-8`}>
        <CourseFields value={value} onChange={update} errors={errors} />
        <div className="mt-6 flex flex-wrap gap-3">
          <button className={btn("primary")} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
          {course.status !== "published" ? (
            <button
              type="button"
              className={btn("secondary")}
              disabled={busy}
              onClick={() => void setStatus("published")}
            >
              Publish
            </button>
          ) : (
            <button
              type="button"
              className={btn("secondary")}
              disabled={busy}
              onClick={() => void setStatus("draft")}
            >
              Unpublish
            </button>
          )}
          <button
            type="button"
            className={btn("secondary")}
            disabled={busy}
            onClick={() => void setStatus("archived")}
          >
            Archive
          </button>
          <Link
            href={`/studio/courses/${course.id}/analytics`}
            className={btn("secondary")}
          >
            Analytics →
          </Link>
          <Link
            href={`/studio/courses/${course.id}/curriculum`}
            className={btn("secondary")}
          >
            Curriculum →
          </Link>
        </div>
      </form>

      <CourseCoupons courseId={course.id} />

      <div className="mt-8 rounded-2xl border border-red-500/30 p-6">
        <h2 className="font-[family-name:var(--font-display)] font-bold text-red-500">
          Delete this course
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          This permanently removes the course, its curriculum and its catalogue
          entry.
        </p>
        <button
          className={btn("danger", "mt-4")}
          onClick={() => setDeleteOpen(true)}
        >
          Delete course
        </button>
      </div>

      <Dialog
        open={deleteOpen}
        title="Delete course?"
        onClose={() => setDeleteOpen(false)}
      >
        <p className="text-sm text-[var(--muted)]">
          <span className="font-bold text-[var(--text)]">{course.title}</span>{" "}
          and its curriculum will be permanently deleted.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            className={btn("secondary")}
            onClick={() => setDeleteOpen(false)}
          >
            Cancel
          </button>
          <button
            className={btn("danger")}
            disabled={busy}
            onClick={() => void remove()}
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
