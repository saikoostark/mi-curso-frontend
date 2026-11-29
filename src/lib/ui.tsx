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
  "w-full rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/60 outline-none transition focus:border-[var(--accent)]";

export const labelCls =
  "mb-1.5 block text-xs font-bold tracking-wide text-[var(--muted)] uppercase";

export const cardCls =
  "rounded-2xl border border-[var(--line)] bg-[var(--card)] backdrop-blur";

export const chipCls =
  "rounded-full border border-[var(--line)] px-3 py-1 text-xs font-bold text-[var(--muted)]";

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
      {error ? (
        <span className="mt-1.5 block text-xs font-semibold text-red-500">
          {error}
        </span>
      ) : null}
    </label>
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
