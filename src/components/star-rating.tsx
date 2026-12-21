"use client";

import { useState } from "react";

/** A star drawn with an outline and a partially filled overlay. */
function StarShape({ fill }: { fill: number }) {
  const clamped = Math.max(0, Math.min(1, fill));
  return (
    <span className="relative inline-block size-5">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="absolute inset-0 size-5 text-[var(--muted)]/40"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      >
        <path
          d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9L12 3Z"
          strokeLinejoin="round"
        />
      </svg>
      {clamped > 0 ? (
        <span
          className="absolute inset-y-0 left-0 overflow-hidden"
          style={{ width: `${clamped * 100}%` }}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-5 text-[var(--accent)]"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={1.6}
          >
            <path
              d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9L12 3Z"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      ) : null}
    </span>
  );
}

/**
 * Five stars, either read-only or a half-star input.
 *
 * When `onChange` is provided each star is split into two hit areas: the left
 * half sets `n - 0.5` and the right half sets `n`, so 3.5, 4.5 and whole stars
 * are all one click away. Hovering previews the value. Without `onChange` the
 * stars are a static summary that fills to the fractional average.
 */
export function StarRating({
  value,
  onChange,
  size = "md",
}: {
  value: number;
  onChange?: (value: number) => void;
  size?: "sm" | "md";
}) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;
  const cls = size === "sm" ? "scale-90" : "";

  if (!onChange) {
    return (
      <span className={`inline-flex items-center gap-0.5 ${cls}`} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <StarShape key={star} fill={shown - (star - 1)} />
        ))}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-0.5 ${cls}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className="relative rounded p-0.5 transition hover:scale-110"
        >
          <StarShape fill={shown - (star - 1)} />
          <button
            type="button"
            aria-label={`${star - 0.5} stars`}
            aria-pressed={value === star - 0.5}
            onMouseEnter={() => setHover(star - 0.5)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(star - 0.5)}
            onBlur={() => setHover(null)}
            onClick={() => onChange(star - 0.5)}
            className="absolute inset-y-0 left-0 w-1/2 cursor-pointer rounded-l focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          />
          <button
            type="button"
            aria-label={`${star} stars`}
            aria-pressed={value === star}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(star)}
            onBlur={() => setHover(null)}
            onClick={() => onChange(star)}
            className="absolute inset-y-0 right-0 w-1/2 cursor-pointer rounded-r focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          />
        </span>
      ))}
    </span>
  );
}
