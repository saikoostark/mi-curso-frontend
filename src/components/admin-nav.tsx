"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/auth/session";

/**
 * Admin sections with the attribute that opens each one.
 *
 * A superuser sees every link. Another account must be staff (the backend
 * refuses the route otherwise) and hold the section's read attribute; the same
 * attribute decides whether the section's API calls succeed.
 */
const LINKS = [
  { href: "/admin/users", label: "Users", attribute: "users:read" },
  { href: "/admin/groups", label: "Groups", attribute: "groups:read" },
  { href: "/admin/courses", label: "Courses", attribute: "courses:read" },
  { href: "/admin/coupons", label: "Coupons", attribute: "coupons:read" },
  {
    href: "/admin/catalogs",
    label: "Catalogs",
    attribute: "catalogs:read",
  },
  { href: "/admin/audit", label: "Audit", attribute: "audit:read" },
  { href: "/admin/wallets", label: "Wallets", attribute: "wallets:read" },
  {
    href: "/admin/purchases",
    label: "Purchases",
    attribute: "purchases:read",
  },
];

export function AdminNav() {
  const pathname = usePathname();
  const { user } = useSession();

  const held = new Set(user?.attributes ?? []);
  const visible = LINKS.filter(
    (link) => user?.isSuperuser || held.has(link.attribute),
  );

  return (
    <nav className="mb-8 flex flex-wrap gap-2">
      {visible.map((link) => (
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
