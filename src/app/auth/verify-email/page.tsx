'use client';

import { useEffect, useRef, useState, use } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = use(searchParams);
  const [state, setState] = useState<'loading' | 'success' | 'error'>(
    'loading',
  );
  const [message, setMessage] = useState('');
  const startedRef = useRef(false);

  useEffect(() => {
    // The verification token is single-use; guard against StrictMode's
    // dev double-invocation, which would consume it and show a false error.
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      if (!token) {
        setState('error');
        setMessage('Missing verification token.');
        return;
      }
      try {
        const result = await api.verifyEmail(token);
        setState('success');
        setMessage(result.message || 'Your account is now verified.');
      } catch (err) {
        setState('error');
        setMessage(
          err instanceof ApiError ? err.message : 'Verification failed.',
        );
      }
    })();
  }, [token]);

  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Email verification</CardTitle>
          <CardDescription>
            {state === 'loading' ? 'Verifying your account…' : 'Result'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {state === 'loading' && (
            <div className="flex items-center justify-center gap-2 py-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Verifying…
            </div>
          )}
          {state === 'success' && (
            <>
              <Alert>
                <AlertTitle>Account verified</AlertTitle>
                <AlertDescription>{message}</AlertDescription>
              </Alert>
              <Button asChild>
                <Link href="/login">Continue to sign in</Link>
              </Button>
            </>
          )}
          {state === 'error' && (
            <>
              <Alert variant="destructive">
                <AlertTitle>Verification failed</AlertTitle>
                <AlertDescription>{message}</AlertDescription>
              </Alert>
              <Button asChild variant="outline">
                <Link href="/login">Back to sign in</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
