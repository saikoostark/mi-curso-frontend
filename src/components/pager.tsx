"use client";

import { cardCls } from "@/lib/ui";

export function Pager({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return null;
  }
  return (
    <div className={`${cardCls} mt-8 flex items-center justify-between px-5 py-3 text-sm`}>
      <button
        type="button"
        className="font-bold text-[var(--muted)] hover:text-[var(--accent)] disabled:opacity-40"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        ← Previous
      </button>
      <span className="text-[var(--muted)]">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        className="font-bold text-[var(--muted)] hover:text-[var(--accent)] disabled:opacity-40"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next →
      </button>
    </div>
  );
}
