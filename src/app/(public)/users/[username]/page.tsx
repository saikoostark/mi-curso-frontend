"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { CourseView, ProfileView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { CourseCard } from "@/components/course-card";
import { CourseBadge } from "@/components/course-badge";
import { btn, cardCls } from "@/lib/ui";
import {
  formatDuration,
  formatPrice,
  ownerName,
} from "@/lib/course";

/** Public creator profile: bio plus every published course they own. */
export default function ProfilePage() {
  const params = useParams<{ username: string }>();
  return <ProfileContent key={params.username} username={params.username} />;
}

function ProfileContent({ username }: { username: string }) {
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [courses, setCourses] = useState<CourseView[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const found = await api.getProfile(username);
        if (!cancelled) {
          setProfile(found);
        }
      } catch {
        if (!cancelled) {
          setNotFound(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username]);

  useEffect(() => {
    if (!profile) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listPublicCourses({
          ownerId: profile.id,
          page,
          limit: 12,
        });
        if (!cancelled) {
          setCourses(data.page);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load this creator's courses.",
          );
          setCourses([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile, page]);

  if (notFound) {
    return (
      <div className={`${cardCls} px-8 py-16 text-center`}>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Profile not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          This account may have been removed.
        </p>
        <Link href="/creators" className={btn("primary", "mt-6")}>
          Browse creators
        </Link>
      </div>
    );
  }

  if (!profile) {
    return <div className={`${cardCls} h-72 animate-pulse opacity-60`} />;
  }

  const name = ownerName(profile);
  const joined = new Date(profile.createdAt).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <section className={`${cardCls} p-6 sm:p-8`}>
        <div className="flex flex-wrap items-start gap-5">
          {profile.avatarUrl ? (
            // SeaweedFS URLs are plain http(s); next/image cannot optimize them.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              alt={`${name} avatar`}
              className="size-20 rounded-2xl border border-[var(--line)] object-cover"
            />
          ) : (
            <span className="grid size-20 place-items-center rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--on-accent)]">
              {name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
              {name}
            </h1>
            <p className="mt-0.5 text-sm font-semibold text-[var(--accent)]">
              @{profile.username}
            </p>
            {profile.bio ? (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed whitespace-pre-line text-[var(--muted)]">
                {profile.bio}
              </p>
            ) : null}
            <p className="mt-3 text-xs text-[var(--muted)]">
              {profile.publishedCourseCount} published course
              {profile.publishedCourseCount === 1 ? "" : "s"} · joined {joined}
            </p>
          </div>
          <Link href="/creators" className={btn("secondary", "text-xs")}>
            ← All creators
          </Link>
        </div>
      </section>

      <h2 className="mt-8 font-[family-name:var(--font-display)] text-xl font-bold">
        Published courses
      </h2>

      {courses === null ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className={`${cardCls} h-56 animate-pulse opacity-60`}
            />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className={`${cardCls} mt-4 px-6 py-10 text-center text-sm text-[var(--muted)]`}>
          No published courses yet.
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              href={`/courses/${course.id}`}
              title={course.title}
              description={course.description ?? "No description yet."}
              coverImageUrl={course.coverImageUrl}
              compact
              badges={<CourseBadge>{course.status}</CourseBadge>}
              price={formatPrice(course.priceCents)}
              author={{
                name: ownerName(course.owner),
                avatarUrl: course.owner.avatarUrl,
              }}
              rating={{
                average: course.ratingAverage,
                count: course.ratingCount,
                commentCount: course.commentCount,
              }}
              meta={
                <>
                  {formatDuration(course.durationSeconds) || "No video"}
                  {" · "}
                  {course.enrollmentCount} enrolled
                </>
              }
            />
          ))}
        </div>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
