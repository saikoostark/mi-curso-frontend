"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import { formatUsdCents, subscribeWalletBalance } from "@/lib/wallet";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { btn } from "@/lib/ui";

export function AppHeader() {
  const { user, status, logout } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [balance, setBalanceCents] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "authenticated" || !user) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const wallet = await api.getWallet();
        if (!cancelled) {
          setBalanceCents(wallet.balanceCents);
        }
      } catch {
        /* chip is best-effort */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, user]);

  useEffect(() => subscribeWalletBalance(setBalanceCents), []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onDocClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  const links: { href: string; label: string }[] = [
    { href: "/courses", label: "Courses" },
    { href: "/creators", label: "Creators" },
  ];
  if (status === "authenticated") {
    links.push(
      { href: "/learning", label: "My Learning" },
      { href: "/studio/courses", label: "Studio" },
      { href: "/media", label: "Media" },
    );
    if (user?.isSuperuser || user?.isStaff) {
      links.push({ href: "/admin/users", label: "Admin" });
    }
  }

  async function signOut() {
    await logout();
    router.replace("/login");
  }

  const funded =
    status === "authenticated" && balance !== null && balance !== "0";

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-sm font-extrabold text-[var(--on-accent)]">
              M
            </span>
            <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">
              MiCurso
            </span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-[var(--muted)] lg:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={
                  pathname.startsWith(link.href)
                    ? "text-[var(--accent)]"
                    : "hover:text-[var(--text)]"
                }
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {funded ? (
            <Link
              href="/account/wallet"
              className="rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent)] transition hover:border-[var(--accent)]"
            >
              {formatUsdCents(balance)}
            </Link>
          ) : null}
          <ThemeSwitcher />
          {status === "authenticated" && user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-full border border-[var(--line)] py-1 pr-3 pl-1 text-sm font-semibold transition hover:border-[var(--accent)]"
              >
                {user.avatarUrl ? (
                  // Plain <img> on purpose: avatars are external or local-IP
                  // URLs (see AGENTS.md media notes), not next/image sources.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={`${user.username} avatar`}
                    className="size-7 rounded-full border border-[var(--line)] object-cover"
                  />
                ) : (
                  <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-xs font-extrabold text-[var(--on-accent)]">
                    {user.username.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-28 truncate sm:block">
                  {user.username}
                </span>
              </button>
              {menuOpen ? (
                <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-2 shadow-2xl shadow-black/20">
                  <p className="truncate px-3 pt-1 pb-2 text-xs text-[var(--muted)]">
                    {user.email}
                  </p>
                  {[
                    { href: "/account", label: "Profile" },
                    { href: "/account/wallet", label: "Wallet" },
                    { href: "/account/purchases", label: "Purchases" },
                    { href: "/account/sessions", label: "Sessions" },
                    { href: "/account/password", label: "Password" },
                    { href: "/account/email", label: "Email" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--accent)]/10 hover:text-[var(--accent)]"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={signOut}
                    className="mt-1 w-full rounded-xl border-t border-[var(--line)] px-3 py-2 text-left text-sm font-semibold text-red-500 hover:bg-red-500/10"
                  >
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : status === "unauthenticated" ? (
            <div className="flex items-center gap-2">
              <Link href="/login" className={btn("ghost")}>
                Sign in
              </Link>
              <Link href="/register" className={btn("primary")}>
                Get started
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
