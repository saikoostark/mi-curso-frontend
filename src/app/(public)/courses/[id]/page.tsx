"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api, idempotencyKey } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import type {
  CourseView,
  CouponValidationView,
  CurriculumView,
  WalletView,
} from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { CurriculumAccordion } from "@/components/curriculum-accordion";
import { CourseEngagement } from "@/components/course-engagement";
import { LessonWatch } from "@/components/lesson-watch";
import { LessonComments } from "@/components/lesson-comments";
import { btn, cardCls, inputCls } from "@/lib/ui";
import { CourseBadge } from "@/components/course-badge";
import { formatDuration, formatPrice, ownerName } from "@/lib/course";
import { formatUsdCents, publishWalletBalance } from "@/lib/wallet";

function CourseDetailClient({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { status, user } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedLessonId = searchParams.get("lesson");
  const [course, setCourse] = useState<CourseView | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [checkout, setCheckout] = useState<{ key: string } | null>(null);
  const [wallet, setWallet] = useState<WalletView | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [previewAs, setPreviewAs] = useState<'anonymous' | 'student' | null>(
    null,
  );
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<CouponValidationView | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    if (status === "loading") {
      return;
    }
    let cancelled = false;
    (async () => {
      const { id } = await params;
      try {
        const courseData = await api.getCourse(id, previewAs);
        const curriculumData = await api
          .getCurriculum(id, previewAs)
          .catch(() => null);
        if (!cancelled) {
          setCourse(courseData);
          setCurriculum(curriculumData);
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
  }, [params, status, previewAs]);

  if (notFound) {
    return (
      <div className={`${cardCls} px-8 py-16 text-center`}>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Course not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          It may be private, unpublished, or gone.
        </p>
        <Link href="/courses" className={btn("primary", "mt-6")}>
          Back to catalogue
        </Link>
      </div>
    );
  }

  if (!course) {
    return <div className={`${cardCls} h-72 animate-pulse opacity-60`} />;
  }

  const viewer = course.viewer;
  const canWatch = Boolean(viewer?.isOwner || viewer?.canAccessContent);
  // Full oversight of every course: superusers, or staff holding `courses:read`.
  const isStaff = Boolean(
    user?.isSuperuser ||
      (user?.isStaff && user.attributes?.includes("courses:read")),
  );
  const canManage = Boolean(viewer?.isOwner || isStaff);
  const ownsCourse = Boolean(user && course.ownerId === user.id);
  const inPreview = previewAs !== null;
  const duration = formatDuration(course.durationSeconds);

  const isFree = course.priceCents === 0;
  const finalPriceCents = coupon?.finalPriceCents ?? course.priceCents;

  const courseId = course.id;
  const queryFor = (lessonId: string) => {
    const query = new URLSearchParams();
    if (previewAs) {
      query.set("viewAs", previewAs);
    }
    query.set("lesson", lessonId);
    return `/courses/${courseId}?${query.toString()}`;
  };
  const backToCourse = previewAs
    ? `/courses/${courseId}?viewAs=${previewAs}`
    : `/courses/${courseId}`;
  const lessons =
    curriculum?.sections.flatMap((section) => section.lessons) ?? [];
  const activeLesson = requestedLessonId
    ? (lessons.find((lesson) => lesson.id === requestedLessonId) ?? null)
    : null;

  const closeCheckout = () => {
    setCheckout(null);
    setCheckoutError(null);
    setCouponCode("");
    setCoupon(null);
    setCouponError(null);
  };

  const refreshCourse = async () => {
    setCourse(await api.getCourse(courseId, previewAs).catch(() => null));
  };

  const applyCoupon = async () => {
    const code = couponCode.trim();
    if (!code) return;
    setApplyingCoupon(true);
    setCouponError(null);
    try {
      setCoupon(await api.validateCoupon(courseId, code));
    } catch (err) {
      setCoupon(null);
      setCouponError(
        err instanceof ApiError ? err.message : "Could not validate that code.",
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const startCheckout = async () => {
    if (status !== "authenticated") {
      router.push(`/login?next=/courses/${courseId}`);
      return;
    }
    setCheckoutError(null);
    setCheckout({ key: idempotencyKey() });
    setWallet(await api.getWallet().catch(() => null));
  };

  const confirmCheckout = async () => {
    if (!checkout) return;
    setCheckingOut(true);
    setCheckoutError(null);
    try {
      // One key per dialog session: a retry after a network blip replays the
      // original command instead of moving money twice.
      const outcome = await api.enroll(
        courseId,
        checkout.key,
        coupon?.code,
      );
      setWallet(outcome.wallet);
      publishWalletBalance(outcome.wallet.balanceCents);
      closeCheckout();
      await refreshCourse();
      toast.success(
        BigInt(outcome.purchase.amountCents) > BigInt(0)
          ? `Enrolled — paid ${formatUsdCents(outcome.purchase.amountCents)}.`
          : "Enrolled for free.",
      );
    } catch (err) {
      const failure = err instanceof ApiError ? err : null;
      if (failure?.code === "insufficient_funds") {
        const required = String(
          failure.meta?.requiredCents ?? course.priceCents,
        );
        const balance = String(
          failure.meta?.balanceCents ?? wallet?.balanceCents ?? "0",
        );
        setCheckoutError(
          `This costs ${formatUsdCents(required)} but your wallet holds ${formatUsdCents(balance)}.`,
        );
      } else if (failure?.code === "already_enrolled") {
        closeCheckout();
        await refreshCourse();
        toast.info("You are already enrolled in this course.");
      } else {
        setCheckoutError(failure?.message ?? "Enrollment failed. Try again.");
      }
    } finally {
      setCheckingOut(false);
    }
  }

  const remainingCents = wallet
    ? (BigInt(wallet.balanceCents) - BigInt(finalPriceCents)).toString()
    : null;

  // Learning happens on this page: `?lesson=` swaps the course description for
  // the player, the playlist and that lesson's comments.
  // A present URL is the authoritative access answer (the API withholds it for
  // locked lessons), and it keeps anonymous preview lessons playable.
  if (activeLesson && curriculum && activeLesson.videoUrl) {
    return (
      <div>
        <LessonWatch
          key={activeLesson.id}
          lesson={activeLesson}
          curriculum={curriculum}
          course={course}
          backHref={backToCourse}
          canAccessContent={canWatch}
          canKeepNotes={viewer?.enrollmentStatus === "active"}
          hrefFor={(lesson) => queryFor(lesson.id)}
        />
        <LessonComments
          courseId={courseId}
          lessonId={activeLesson.id}
          canComment={viewer?.enrollmentStatus === "active"}
          currentUserId={user?.id ?? null}
          canModerate={Boolean(viewer?.isOwner || user?.isSuperuser)}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {course.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={course.coverImageUrl}
              alt=""
              className="mb-6 h-56 w-full rounded-2xl border border-[var(--line)] object-cover"
            />
          ) : null}
          <div className="flex flex-wrap items-center gap-1.5">
            <CourseBadge>{course.status}</CourseBadge>
            <CourseBadge>{course.visibility}</CourseBadge>
            {isStaff ? (
              <CourseBadge tone="admin">Fully accessed by admin</CourseBadge>
            ) : null}
            {ownsCourse ? <CourseBadge tone="owner">Your course</CourseBadge> : null}
            {course.catalogs.map((catalog) => (
              <CourseBadge key={catalog.id}>{catalog.name}</CourseBadge>
            ))}
          </div>

          {canManage ? (
            <div className={`${cardCls} mt-4 flex flex-wrap items-center gap-2 p-3`}>
              <span className="mr-1 text-xs font-extrabold tracking-wide text-[var(--muted)] uppercase">
                Preview as
              </span>
              {(
                [
                  [null, "Manager"],
                  ["student", "Student"],
                  ["anonymous", "Visitor"],
                ] as const
              ).map(([value, label]) => {
                const active = previewAs === value;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPreviewAs(value)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                        : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--accent)]/50"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : null}

          {inPreview ? (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-4 py-3 text-sm">
              <span className="font-bold text-[var(--accent)]">
                Previewing as {previewAs === "student" ? "a student" : "a visitor"}
              </span>
              <span className="text-[var(--muted)]">
                {previewAs === "student"
                  ? "The curriculum is unlocked as an enrolled learner would see it."
                  : "Locked lessons show what a logged-out learner sees."}
              </span>
              <button
                type="button"
                onClick={() => setPreviewAs(null)}
                className="ml-auto text-xs font-bold text-[var(--accent)] underline underline-offset-2"
              >
                Exit preview
              </button>
            </div>
          ) : null}
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl leading-tight font-extrabold tracking-tight">
            {course.title}
          </h1>
          <p className="mt-3 text-sm text-[var(--muted)]">
            by{" "}
            <Link
              href={`/users/${course.owner.username}`}
              className="font-bold text-[var(--text)] hover:text-[var(--accent)]"
            >
              {ownerName(course.owner)}
            </Link>{" "}
            · {course.enrollmentCount} enrolled
            {duration ? ` · ${duration}` : ""}
            {curriculum ? ` · ${curriculum.totalLessons} lessons` : ""}
          </p>
          {course.description ? (
            <p className="mt-6 text-base leading-relaxed text-[var(--muted)]">
              {course.description}
            </p>
          ) : null}
        </div>

        <aside className={`${cardCls} h-fit p-6`}>
          <p className="font-[family-name:var(--font-display)] text-3xl font-extrabold text-[var(--accent)]">
            {formatPrice(course.priceCents)}
          </p>
          {inPreview ? (
            <p className="mt-5 rounded-xl border border-[var(--line)] px-4 py-3 text-sm text-[var(--muted)]">
              You are previewing this course.{" "}
              <button
                type="button"
                onClick={() => setPreviewAs(null)}
                className="font-bold text-[var(--accent)] underline underline-offset-2"
              >
                Exit preview
              </button>{" "}
              to manage or enroll.
            </p>
          ) : viewer?.isOwner ? (
            <Link
              href={`/studio/courses/${course.id}`}
              className={btn("primary", "mt-5 w-full")}
            >
              Manage in studio
            </Link>
          ) : isStaff ? (
            <p className="mt-5 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent)]/5 px-4 py-3 text-sm text-[var(--muted)]">
              Full admin access — every lesson is unlocked. Use the preview
              switch above to see the student view.
            </p>
          ) : viewer?.canAccessContent ? (
            <p className="mt-5 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent)]/5 px-4 py-3 text-sm text-[var(--muted)]">
              <span className="font-bold text-[var(--accent)]">
                You are enrolled.
              </span>{" "}
              Pick any lesson below to start watching.
            </p>
          ) : viewer?.isPurchasable ? (
            <button
              type="button"
              className={btn("primary", "mt-5 w-full")}
              onClick={startCheckout}
            >
              {isFree ? "Enroll now" : "Buy with wallet"}
            </button>
          ) : (
            <p className="mt-5 text-sm text-[var(--muted)]">
              Enrollment for this course is not open yet.
            </p>
          )}
          {status === "unauthenticated" ? (
            <p className="mt-4 text-xs text-[var(--muted)]">
              <Link href="/login" className="font-bold text-[var(--accent)]">
                Sign in
              </Link>{" "}
              to see your access status.
            </p>
          ) : null}
        </aside>
      </div>

      {curriculum && curriculum.sections.length > 0 ? (
        <section className="mt-12">
          <CurriculumAccordion
            curriculum={curriculum}
            canAccessContent={canWatch}
            coverImageUrl={course.coverImageUrl}
            hrefFor={(lesson) => queryFor(lesson.id)}
          />
        </section>
      ) : null}

      <CourseEngagement
        courseId={courseId}
        canComment={status === "authenticated"}
        canRate={Boolean(
          viewer?.enrollmentStatus === "active" && !viewer?.isOwner,
        )}
        rateDisabledReason={
          viewer?.isOwner
            ? "You cannot rate your own course."
            : "Only students enrolled in this course can rate it."
        }
        currentUserId={user?.id ?? null}
        canModerate={Boolean(viewer?.isOwner || user?.isSuperuser)}
      />

      <Dialog
        open={checkout !== null}
        title={isFree ? "Enroll for free" : "Confirm purchase"}
        onClose={closeCheckout}
      >
        <div className="space-y-4 text-sm">
          <dl className="space-y-2">
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted)]">Course</dt>
              <dd className="font-bold">{course.title}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted)]">Price</dt>
              <dd>{formatPrice(course.priceCents)}</dd>
            </div>
            {coupon ? (
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--muted)]">
                  Coupon {coupon.code}
                </dt>
                <dd className="font-bold text-green-500">
                  −{formatPrice(coupon.discountCents)}
                </dd>
              </div>
            ) : null}
            {!isFree && coupon ? (
              <div className="flex justify-between gap-4 border-t border-[var(--line)] pt-2">
                <dt className="font-bold">Total</dt>
                <dd className="font-extrabold text-[var(--accent)]">
                  {formatPrice(finalPriceCents)}
                </dd>
              </div>
            ) : null}
            {!isFree ? (
              <>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--muted)]">Wallet balance</dt>
                  <dd>
                    {wallet ? formatUsdCents(wallet.balanceCents) : "Loading…"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--muted)]">After purchase</dt>
                  <dd className="font-bold text-[var(--accent)]">
                    {remainingCents ? formatUsdCents(remainingCents) : "…"}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>

          {!isFree && !coupon ? (
            <div>
              <div className="flex gap-2">
                <input
                  className={`${inputCls} min-w-0 flex-1 px-3 py-2 text-sm uppercase`}
                  placeholder="Coupon code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  aria-label="Coupon code"
                />
                <button
                  type="button"
                  className={btn("secondary")}
                  disabled={applyingCoupon || !couponCode.trim()}
                  onClick={applyCoupon}
                >
                  {applyingCoupon ? "Checking…" : "Apply"}
                </button>
              </div>
              {couponError ? (
                <p className="mt-2 text-xs font-semibold text-red-500">
                  {couponError}
                </p>
              ) : null}
            </div>
          ) : null}
          {coupon ? (
            <p className="flex items-center justify-between gap-3 rounded-xl border border-green-500/40 bg-green-500/10 px-4 py-2 text-xs text-green-600">
              <span>
                <span className="font-bold">{coupon.code}</span> applied —{" "}
                {coupon.title}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCoupon(null);
                  setCouponCode("");
                  setCouponError(null);
                }}
                className="font-bold underline underline-offset-2"
              >
                Remove
              </button>
            </p>
          ) : null}

          {checkoutError ? (
            <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-red-500">
              {checkoutError}{" "}
              <Link
                href="/account/wallet"
                className="font-bold underline underline-offset-2"
              >
                Top up your wallet
              </Link>
              .
            </p>
          ) : null}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              className={btn("secondary", "flex-1")}
              onClick={closeCheckout}
            >
              Cancel
            </button>
            <button
              type="button"
              className={btn("primary", "flex-1")}
              disabled={checkingOut}
              onClick={confirmCheckout}
            >
              {checkingOut
                ? "Working…"
                : isFree
                  ? "Enroll"
                  : "Pay with wallet"}
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export default function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className={`${cardCls} h-72 animate-pulse opacity-60`} />}>
      <CourseDetailClient params={params} />
    </Suspense>
  );
}
