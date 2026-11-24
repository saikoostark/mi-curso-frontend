'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { formatUsdCents } from '@/lib/wallet';
import { useSession } from '@/lib/auth/session';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function AppHeader() {
  const { user, logout } = useSession();
  const router = useRouter();
  const [balanceCents, setBalanceCents] = useState<string | null>(null);

  const initial = (user?.username ?? user?.email ?? '?').charAt(0).toUpperCase();

  // Funded users get a balance chip; unfunded reads are silently ignored.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    api
      .getWallet()
      .then((wallet) => {
        if (!cancelled && wallet.walletId !== null) {
          setBalanceCents(wallet.balanceCents);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleSignOut() {
    await logout();
    router.replace('/login');
  }

  return (
    <header className="sticky top-0 z-10 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/media" className="font-semibold">
            MiCurso
          </Link>
          <nav className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm">
              <Link href="/media">Media</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/learning">My Learning</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/studio">Studio</Link>
            </Button>
            {user?.isSuperuser && (
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin">Admin</Link>
              </Button>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {balanceCents !== null && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/account/wallet">{formatUsdCents(balanceCents)}</Link>
            </Button>
          )}
          <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="size-8 rounded-full p-0">
              <Avatar className="size-8">
                <AvatarFallback>{initial}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p className="text-sm font-medium text-foreground">
                {user?.username}
              </p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/account">Account settings</Link>
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={handleSignOut}>
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
