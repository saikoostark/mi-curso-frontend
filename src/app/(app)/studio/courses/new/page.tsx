"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import {
  CourseFields,
  EMPTY_COURSE,
  coursePriceCents,
  type CourseFormValue,
} from "@/components/course-fields";
import { btn, cardCls } from "@/lib/ui";

export default function NewCoursePage() {
  const router = useRouter();
  const [value, setValue] = useState<CourseFormValue>(EMPTY_COURSE);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  function update(next: CourseFormValue) {
    setValue(next);
    if (Object.keys(errors).length > 0) {
      setErrors({});
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const priceCents = coursePriceCents(value);
    if (priceCents === null) {
      setErrors({
        priceDollars: "Price must look like 0, 19 or 49.00.",
      });
      return;
    }
    setBusy(true);
    try {
      const course = await api.createCourse({
        title: value.title,
        slug: value.slug,
        description: value.description || null,
        coverImageUrl: value.coverImageUrl,
        priceCents,
        visibility: value.visibility,
        catalogIds: value.catalogIds,
      });
      toast.success("Draft created — build the curriculum next.");
      router.replace(`/studio/courses/${course.id}/curriculum`);
    } catch (err) {
      setErrors(
        reportApiError(err, "Could not create course.", {
          priceCents: "priceDollars",
        }),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        New course
      </h1>
      <form onSubmit={submit} noValidate className={`${cardCls} mt-8 p-8`}>
        <CourseFields value={value} onChange={update} errors={errors} />
        <div className="mt-6 flex gap-3">
          <button className={btn("primary")} disabled={busy}>
            {busy ? "Creating…" : "Create draft"}
          </button>
          <button
            type="button"
            className={btn("secondary")}
            onClick={() => router.back()}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
