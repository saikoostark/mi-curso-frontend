import type { ReactNode } from "react";

/**
 * Small status pill used over course covers and in course headers. One recipe
 * keeps padding, size and contrast consistent everywhere it appears.
 */
export function CourseBadge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "admin" | "owner";
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    neutral:
      "border-[var(--line)] bg-[var(--bg)]/85 text-[var(--muted)]",
    admin:
      "border-[var(--accent)]/35 bg-[var(--accent)]/15 text-[var(--accent)]",
    owner:
      "border-[var(--accent-2)]/45 bg-[var(--accent-2)]/15 text-[var(--text)]",
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] leading-4 font-extrabold tracking-wide whitespace-nowrap uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
