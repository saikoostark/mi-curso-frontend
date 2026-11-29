import Link from "next/link";
import { ThemeSwitcher } from "@/components/theme-switcher";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-sm font-extrabold text-[var(--on-accent)]">
            M
          </span>
          <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">
            MiCurso
          </span>
        </Link>
        <ThemeSwitcher />
      </header>
      <div className="flex flex-1 items-center justify-center px-6 pb-24">
        <div className="w-full max-w-md">
          {children}
          <p className="mt-6 text-center text-xs text-[var(--muted)]">
            MiCurso — learn what you love, in the look you choose.
          </p>
        </div>
      </div>
    </div>
  );
}
