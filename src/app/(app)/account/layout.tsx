import Link from 'next/link';

const TABS = [
  { href: '/account', label: 'Profile' },
  { href: '/account/password', label: 'Password' },
  { href: '/account/email', label: 'Email' },
  { href: '/account/wallet', label: 'Wallet' },
  { href: '/account/sessions', label: 'Sessions' },
];

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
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
