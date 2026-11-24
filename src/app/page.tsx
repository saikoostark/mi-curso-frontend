'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth/session';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/media');
    }
  }, [status, router]);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-4 text-center">
      <div className="grid gap-2">
        <h1 className="text-4xl font-semibold tracking-tight">MiCurso</h1>
        <p className="max-w-md text-muted-foreground">
          Build courses, upload media, and deliver video lessons.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/courses">Browse courses</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/register">Create account</Link>
        </Button>
      </div>
    </div>
  );
}
