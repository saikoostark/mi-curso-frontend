import { redirect } from "next/navigation";

/**
 * Course viewing and learning both live on `/courses/:id`. Old lesson links
 * (bookmarks, shared URLs) redirect to the course page with that lesson open.
 */
export default async function LessonRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; lessonId: string }>;
  searchParams: Promise<{ viewAs?: string | string[] }>;
}) {
  const { id, lessonId } = await params;
  const query = new URLSearchParams();
  query.set("lesson", lessonId);
  const { viewAs } = await searchParams;
  if (typeof viewAs === "string" && (viewAs === "student" || viewAs === "anonymous")) {
    query.set("viewAs", viewAs);
  }
  redirect(`/courses/${id}?${query.toString()}`);
}
