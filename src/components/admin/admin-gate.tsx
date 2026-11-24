'use client';

import { useSession } from '@/lib/auth/session';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Renders `children` only for superusers. The backend enforces per-route
 * capability guards; the frontend uses the superuser flag as its only
 * available signal for showing the management surface.
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { user, status } = useSession();

  if (status === 'loading') {
    return <Skeleton className="h-40 w-full" />;
  }

  if (!user?.isSuperuser) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Admin access required</AlertTitle>
        <AlertDescription>
          This area is restricted to superuser accounts.
        </AlertDescription>
      </Alert>
    );
  }

  return <>{children}</>;
}
