"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api, idempotencyKey } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import type { CourseView, CurriculumView, WalletView } from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { CurriculumAccordion } from "@/components/curriculum-accordion";
import { CourseEngagement } from "@/components/course-engagement";
import { btn, cardCls, chipCls } from "@/lib/ui";
import { formatPrice, ownerName } from "@/lib/course";
import { formatUsdCents, publishWalletBalance } from "@/lib/wallet";

export default function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { status, user } = useSession();
  const router = useRouter();
  const [course, setCourse] = useState<CourseView | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [checkout, setCheckout] = useState<{ key: string } | null>(null);
  const [wallet, setWallet] = useState<WalletView | null>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") {
      return;
    }
    let cancelled = false;
    (async () => {
      const { id } = await params;
      try {
        const courseData = await api.getCourse(id);
        const curriculumData = await api.getCurriculum(id).catch(() => null);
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
  }, [params, status]);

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
  const hours = curriculum
    ? Math.round(curriculum.totalDurationSeconds / 3600)
    : null;

  const isFree = course.priceCents === 0;

  const courseId = course.id;

  const closeCheckout = () => {
    setCheckout(null);
    setCheckoutError(null);
  };

  const refreshCourse = async () => {
    setCourse(await api.getCourse(courseId).catch(() => null));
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
      const outcome = await api.enroll(courseId, checkout.key);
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
    ? (BigInt(wallet.balanceCents) - BigInt(course.priceCents)).toString()
    : null;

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
          <div className="flex flex-wrap items-center gap-2">
            <span className={chipCls}>{course.status}</span>
            <span className={chipCls}>{course.visibility}</span>
            {course.catalogs.map((catalog) => (
              <span key={catalog.id} className={chipCls}>
                {catalog.name}
              </span>
            ))}
          </div>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl leading-tight font-extrabold tracking-tight">
            {course.title}
          </h1>
          <p className="mt-3 text-sm text-[var(--muted)]">
            by{" "}
            <span className="font-bold text-[var(--text)]">
              {ownerName(course.owner)}
            </span>{" "}
            · {course.enrollmentCount} enrolled
            {hours ? ` · ~${hours} h` : ""}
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
          {viewer?.isOwner ? (
            <Link
              href={`/studio/courses/${course.id}`}
              className={btn("primary", "mt-5 w-full")}
            >
              Manage in studio
            </Link>
          ) : viewer?.canAccessContent ? (
            <Link href="/learning" className={btn("primary", "mt-5 w-full")}>
              Start learning
            </Link>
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
            hrefFor={(lesson) => `/courses/${courseId}/lessons/${lesson.id}`}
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
