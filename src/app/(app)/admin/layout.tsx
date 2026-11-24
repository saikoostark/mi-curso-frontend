import Link from 'next/link';

const TABS = [
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/courses', label: 'Courses' },
  { href: '/admin/wallets', label: 'Wallets' },
  { href: '/admin/catalogs', label: 'Catalogs' },
  { href: '/admin/groups', label: 'Groups' },
  { href: '/admin/audit', label: 'Audit logs' },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="text-sm text-muted-foreground">
          Platform management surface.
        </p>
        <nav className="mt-2 flex flex-wrap gap-1 border-b pb-2">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="rounded px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}
