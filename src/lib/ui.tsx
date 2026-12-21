import type { ReactNode } from "react";

/**
 * Shared token-driven class recipes. Every page styles itself through these
 * so the seven themes restyle the whole app in one place (globals.css).
 */

export function btn(
  kind: "primary" | "secondary" | "danger" | "ghost" = "primary",
  extra = "",
): string {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 px-5 py-2.5";
  const variants: Record<string, string> = {
    primary:
      "bg-[var(--accent)] text-[var(--on-accent)] shadow-lg shadow-[var(--glow-a)] hover:brightness-110",
    secondary:
      "border border-[var(--line)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
    danger:
      "bg-red-600 text-white hover:bg-red-500 dark:bg-red-500/15 dark:text-red-400",
    ghost: "text-[var(--muted)] hover:text-[var(--text)]",
  };
  return `${base} ${variants[kind]} ${extra}`;
}

export const inputCls =
  "w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 outline-none transition focus:border-[var(--accent)] aria-invalid:border-red-500/70";

export const labelCls =
  "mb-1.5 block text-xs font-bold tracking-wide text-[var(--muted)] uppercase";

export const cardCls =
  "rounded-2xl border border-[var(--line)] bg-[var(--card)] backdrop-blur";

export const chipCls =
  "rounded-full border border-[var(--line)] px-3 py-1 text-xs font-bold text-[var(--muted)]";

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | null;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
      {error ? (
        <span
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-red-500"
        >
          <WarningIcon />
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1.5 block text-xs text-[var(--muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

function WarningIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      fill="currentColor"
      className="mt-px size-3.5 shrink-0"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-11.25a.75.75 0 0 0-1.5 0v4a.75.75 0 0 0 1.5 0v-4ZM10 14.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex gap-3">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div
      className={`${cardCls} px-8 py-14 text-center`}
    >
      <p className="font-[family-name:var(--font-display)] text-lg font-bold">
        {title}
      </p>
      {hint ? (
        <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted)]">
          {hint}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
