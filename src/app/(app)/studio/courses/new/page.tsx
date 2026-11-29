"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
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
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const priceCents = coursePriceCents(value);
    if (priceCents === null) {
      toast.error("Price must look like 0, 19 or 49.00.");
      return;
    }
    setBusy(true);
    try {
      const course = await api.createCourse({
        title: value.title,
        slug: value.slug,
        description: value.description || null,
        priceCents,
        visibility: value.visibility,
        catalogIds: value.catalogIds,
      });
      toast.success("Draft created — build the curriculum next.");
      router.replace(`/studio/courses/${course.id}/curriculum`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not create course.",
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
      <form onSubmit={submit} className={`${cardCls} mt-8 p-8`}>
        <CourseFields value={value} onChange={setValue} />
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
