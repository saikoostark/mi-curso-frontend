'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api, ApiError, setAccessToken } from '@/lib/api';
import type { SessionView } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionView[] | null>(null);
  const [fleetBusy, setFleetBusy] = useState(false);
  const router = useRouter();

  async function load() {
    try {
      const result = await api.listSessions();
      setSessions(result.sessions);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Could not load sessions.');
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.listSessions();
        if (!cancelled) setSessions(result.sessions);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load sessions.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function revoke(id: string) {
    try {
      await api.revokeSession(id);
      toast.success('Session revoked');
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Revoke failed.');
    }
  }

  async function logoutOthers() {
    if (!window.confirm('Log out of every other device?')) return;
    setFleetBusy(true);
    try {
      const result = await api.logoutOthers();
      toast.success(result.message);
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not log out others.',
      );
    } finally {
      setFleetBusy(false);
    }
  }

  async function logoutEverywhere() {
    if (!window.confirm('Log out of ALL devices, including this one?')) return;
    setFleetBusy(true);
    try {
      await api.logoutAll();
    } catch {
      // The server session is gone either way; clear locally regardless.
    } finally {
      setAccessToken(null);
      router.replace('/login');
    }
  }

  if (!sessions) {
    return <Skeleton className="h-40 w-full" />;
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={fleetBusy}
          onClick={logoutOthers}
        >
          Log out other devices
        </Button>
        <Button
          variant="destructive"
          size="sm"
          disabled={fleetBusy}
          onClick={logoutEverywhere}
        >
          Log out everywhere
        </Button>
      </div>
      {sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active sessions.</p>
      ) : (
        sessions.map((session) => (
          <Card key={session.id}>
            <CardContent className="flex items-center justify-between gap-4 pt-4">
              <div className="grid gap-0.5 text-sm">
                <p className="font-medium">
                  {session.userAgent ?? 'Unknown device'}
                  {session.current && ' (this device)'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {session.ip ?? '—'} · last used{' '}
                  {new Date(session.lastUsedAt).toLocaleString()}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={session.current}
                onClick={() => revoke(session.id)}
              >
                Revoke
              </Button>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
