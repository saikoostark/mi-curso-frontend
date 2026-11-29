"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/groups", label: "Groups" },
  { href: "/admin/courses", label: "Courses" },
  { href: "/admin/catalogs", label: "Catalogs" },
  { href: "/admin/audit", label: "Audit" },
  { href: "/admin/wallets", label: "Wallets" },
  { href: "/admin/purchases", label: "Purchases" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="mb-8 flex flex-wrap gap-2">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={
            pathname.startsWith(link.href)
              ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-bold text-[var(--on-accent)]"
              : "rounded-full border border-[var(--line)] px-4 py-1.5 text-sm font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          }
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
