'use client';

import { useEffect, useRef, useState, use } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { EmailChangePreview } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'preview'; preview: EmailChangePreview }
  | { kind: 'done' };

export default function ApproveEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = use(searchParams);
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [submitting, setSubmitting] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      if (!token) {
        setState({ kind: 'error', message: 'Missing approval token.' });
        return;
      }
      try {
        const preview = await api.previewEmailApprove(token);
        setState({ kind: 'preview', preview });
      } catch (err) {
        setState({
          kind: 'error',
          message:
            err instanceof ApiError ? err.message : 'This link is invalid.',
        });
      }
    })();
  }, [token]);

  async function approve() {
    if (!token) return;
    setSubmitting(true);
    try {
      await api.approveEmail(token);
      setState({ kind: 'done' });
    } catch (err) {
      setState({
        kind: 'error',
        message: err instanceof ApiError ? err.message : 'Approval failed.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Email change</CardTitle>
          <CardDescription>
            {state.kind === 'loading'
              ? 'Checking the approval link…'
              : 'Approve the new email address'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {state.kind === 'loading' && (
            <div className="flex items-center justify-center gap-2 py-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Checking…
            </div>
          )}
          {state.kind === 'error' && (
            <Alert variant="destructive">
              <AlertTitle>Approval failed</AlertTitle>
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          {state.kind === 'preview' && (
            <>
              <p className="text-sm text-muted-foreground">
                Confirm changing your email to{' '}
                <span className="font-medium text-foreground">
                  {state.preview.newEmail}
                </span>
                ? You&apos;ll need to verify the new address afterwards.
              </p>
              <Button onClick={approve} disabled={submitting}>
                Approve
              </Button>
            </>
          )}
          {state.kind === 'done' && (
            <>
              <Alert>
                <AlertTitle>Email changed</AlertTitle>
                <AlertDescription>
                  A verification link was sent to your new address.
                </AlertDescription>
              </Alert>
              <Button asChild>
                <Link href="/login">Back to sign in</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
