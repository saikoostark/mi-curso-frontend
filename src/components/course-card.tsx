"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { cardCls } from "@/lib/ui";
import { StarRating } from "@/components/star-rating";

/**
 * Where the same course record is shown:
 * - `grid`  — catalogue and landing tiles, cover on top.
 * - `row`   — studio management list, small cover and actions on the right.
 * - `shelf` — My Learning cards, cover banner above the details.
 */
export type CourseCardVariant = "grid" | "row" | "shelf";

export interface CourseCardAuthor {
  name: string;
  avatarUrl?: string | null;
}

export interface CourseCardProps {
  /** Where the card opens (the title is the link). */
  href: string;
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
  /** Tailwind gradient classes used when the course has no cover image. */
  gradient?: string;
  /** Small chips drawn over the cover (status, level, preview…). */
  badges?: ReactNode;
  /** Price pill drawn over the cover. */
  price?: string;
  author?: CourseCardAuthor;
  /** Learner rating and discussion size, when the source carries them. */
  rating?: { average: number | null; count: number; commentCount: number };
  /** Last line of the body: counts, dates, visibility… */
  meta?: ReactNode;
  /** Buttons shown under (or beside) the card content. */
  actions?: ReactNode;
  variant?: CourseCardVariant;
  /** Tighter padding and type, for dense multi-column grids. */
  compact?: boolean;
}

const DEFAULT_GRADIENT =
  "from-[var(--accent)]/35 via-[var(--accent)]/15 to-[var(--accent-2)]/30";

/** Cover image with a themed gradient fallback, so every card shows a cover. */
function CourseCover({
  src,
  gradient,
  className = "",
}: {
  src?: string | null;
  gradient?: string;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${gradient || DEFAULT_GRADIENT} ${className}`}
    >
      {src && !broken ? (
        // SeaweedFS URLs are plain http(s); next/image cannot optimise them.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="size-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid size-full place-items-center text-[var(--accent)]/70"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-8">
            <path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14Z" />
          </svg>
        </span>
      )}
    </div>
  );
}

/** Stars plus `4.5 (12) · 3 comments`, or an invitation when unrated. */
function RatingLine({
  rating,
}: {
  rating: { average: number | null; count: number; commentCount: number };
}) {
  const comments = `${rating.commentCount} comment${rating.commentCount === 1 ? "" : "s"}`;
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
      <StarRating value={rating.average ?? 0} size="sm" />
      <span className="text-[var(--text)]">
        {rating.average == null ? "New" : rating.average.toFixed(1)}
      </span>
      <span>({rating.count})</span>
      <span aria-hidden="true">·</span>
      <span>{comments}</span>
    </span>
  );
}

function AuthorLine({ author }: { author: CourseCardAuthor }) {
  return (
    <span className="flex min-w-0 items-center gap-2 font-semibold text-[var(--muted)]">
      {author.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={author.avatarUrl}
          alt=""
          className="size-6 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--accent)]/15 text-xs font-bold text-[var(--accent)]">
          {author.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <span className="truncate">{author.name}</span>
    </span>
  );
}

/**
 * One card recipe for every course surface. New information is added once, in
 * `CourseCardProps`, and every caller can opt into it through a prop instead of
 * growing another copy of the design.
 */
export function CourseCard({
  href,
  title,
  description,
  coverImageUrl,
  gradient,
  badges,
  price,
  author,
  rating,
  meta,
  actions,
  variant = "grid",
  compact = false,
}: CourseCardProps) {
  const titleLink = (
    <Link
      href={href}
      className="font-[family-name:var(--font-display)] font-bold transition hover:text-[var(--accent)]"
    >
      {title}
    </Link>
  );

  if (variant === "row") {
    return (
      <article className={`${cardCls} flex flex-wrap items-center gap-4 p-4`}>
        <Link href={href} className="shrink-0">
          <CourseCover
            src={coverImageUrl}
            gradient={gradient}
            className="h-16 w-28 rounded-lg border border-[var(--line)]"
          />
        </Link>
        <div className="min-w-0 flex-1">
          {badges ? (
            <div className="mb-1 flex flex-wrap items-center gap-2">{badges}</div>
          ) : null}
          <p className="truncate text-base">{titleLink}</p>
          {description ? (
            <p className="mt-0.5 line-clamp-1 text-xs text-[var(--muted)]">
              {description}
            </p>
          ) : null}
          {rating ? (
            <div className="mt-1">
              <RatingLine rating={rating} />
            </div>
          ) : null}
          {meta ? (
            <p className="mt-1 text-xs text-[var(--muted)]">{meta}</p>
          ) : null}
        </div>
        {actions ? <div className="flex gap-2">{actions}</div> : null}
      </article>
    );
  }

  if (variant === "shelf") {
    return (
      <article className={`${cardCls} flex flex-col overflow-hidden`}>
        <Link href={href} className="block">
          <CourseCover
            src={coverImageUrl}
            gradient={gradient}
            className="aspect-video w-full"
          />
        </Link>
        <div className="flex flex-1 flex-col p-5">
          {badges ? (
            <div className="mb-2 flex flex-wrap items-center gap-2">{badges}</div>
          ) : null}
          <p className="text-lg leading-snug">{titleLink}</p>
          {description ? (
            <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">
              {description}
            </p>
          ) : null}
          {rating ? (
            <div className="mt-2">
              <RatingLine rating={rating} />
            </div>
          ) : null}
          {meta ? (
            <p className="mt-2 text-xs text-[var(--muted)]">{meta}</p>
          ) : null}
          {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </article>
    );
  }

  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] backdrop-blur transition hover:-translate-y-1 hover:border-[var(--accent)]/50 hover:shadow-xl hover:shadow-[var(--glow-a)]"
    >
      <div className="relative">
        <CourseCover
          src={coverImageUrl}
          gradient={gradient}
          className="aspect-video w-full"
        />
        {badges ? (
          <span
            className={`absolute flex flex-wrap gap-1 ${compact ? "top-2 left-2" : "top-3 left-3 gap-1.5"}`}
          >
            {badges}
          </span>
        ) : null}
        {price ? (
          <span
            className={`absolute rounded-full bg-black/50 font-bold text-white backdrop-blur ${
              compact
                ? "right-2 bottom-2 px-2 py-0.5 text-[11px]"
                : "right-3 bottom-3 px-3 py-1 text-xs"
            }`}
          >
            {price}
          </span>
        ) : null}
      </div>
      <div className={`flex flex-1 flex-col ${compact ? "p-3.5" : "p-5"}`}>
        <h3
          className={`font-[family-name:var(--font-display)] leading-snug font-bold group-hover:text-[var(--accent)] ${
            compact ? "text-sm" : "text-lg"
          }`}
        >
          {title}
        </h3>
        {description ? (
          <p
            className={`line-clamp-2 flex-1 text-[var(--muted)] ${
              compact ? "mt-1 text-xs leading-snug" : "mt-1 text-sm leading-relaxed"
            }`}
          >
            {description}
          </p>
        ) : (
          <div className="flex-1" />
        )}
        {rating ? (
          <div className={compact ? "mt-2" : "mt-3"}>
            <RatingLine rating={rating} />
          </div>
        ) : null}
        {author || meta ? (
          <div
            className={`flex items-center justify-between gap-2 ${
              compact ? "mt-3 text-xs" : "mt-4 gap-3 text-sm"
            }`}
          >
            {author ? <AuthorLine author={author} /> : <span />}
            {meta ? (
              <span
                className={`shrink-0 font-semibold text-[var(--muted)] ${
                  compact ? "text-[10px]" : "text-xs"
                }`}
              >
                {meta}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
