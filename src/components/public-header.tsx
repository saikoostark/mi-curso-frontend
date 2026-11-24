'use client';

import Link from 'next/link';
import { useSession } from '@/lib/auth/session';
import { Button } from '@/components/ui/button';

export function PublicHeader() {
  const { user } = useSession();

  return (
    <header className="sticky top-0 z-10 border-b bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold">
            MiCurso
          </Link>
          <nav className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm">
              <Link href="/courses">Courses</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/catalogs">Categories</Link>
            </Button>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/media">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Create account</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
