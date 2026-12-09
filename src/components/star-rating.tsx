"use client";

import { useState } from "react";

function Star({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`size-5 ${filled ? "text-[var(--accent)]" : "text-[var(--muted)]/40"}`}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path
        d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.4l6.1-.9L12 3Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Five stars, either read-only or a radio-style input.
 *
 * When `onChange` is provided each star is a button with an accessible label;
 * hovering previews the value and clicking commits it. Without `onChange` the
 * stars are a static summary (the caller renders the number separately).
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
          <Star key={star} filled={star <= Math.round(shown)} />
        ))}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-0.5 ${cls}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          aria-label={`${star} star${star === 1 ? "" : "s"}`}
          aria-pressed={value === star}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(null)}
          onFocus={() => setHover(star)}
          onBlur={() => setHover(null)}
          onClick={() => onChange(star)}
          className="rounded p-0.5 transition hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Star filled={star <= shown} />
        </button>
      ))}
    </span>
  );
}
