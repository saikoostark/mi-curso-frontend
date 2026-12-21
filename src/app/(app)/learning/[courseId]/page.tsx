import { redirect } from "next/navigation";

/**
 * Course viewing always happens on `/courses/:id`; the old learning detail
 * route redirects there so existing bookmarks keep working.
 */
export default async function LearningCourseRedirect({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  redirect(`/courses/${courseId}`);
}
