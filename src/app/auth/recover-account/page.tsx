'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import {
  recoverAccountSchema,
  type RecoverAccountInput,
} from '@/lib/validators';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * Deleted-account recovery. Without a token it requests a recovery link;
 * with `?token=` (the emailed link) it asks for confirmation and approves,
 * which undeletes the account and sends a password-reset email.
 */
export default function RecoverAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = use(searchParams);
  const [requested, setRequested] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [approving, setApproving] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RecoverAccountInput>({
    resolver: zodResolver(recoverAccountSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await api.recoverAccount(values.email);
      setRequested(true);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Recovery request failed.',
      );
    }
  });

  async function handleApprove() {
    if (!token) return;
    setApproving(true);
    try {
      const result = await api.approveRecovery(token);
      setDone(result.message);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not restore account.',
      );
    } finally {
      setApproving(false);
    }
  }

  if (token) {
    if (done) {
      return (
        <Shell>
          <CardHeader>
            <CardTitle>Account restored</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 text-sm text-muted-foreground">
            <p>{done}</p>
            <Button asChild variant="outline">
              <Link href="/login">Back to sign in</Link>
            </Button>
          </CardContent>
        </Shell>
      );
    }
    return (
      <Shell>
        <CardHeader>
          <CardTitle>Recover your account</CardTitle>
          <CardDescription>
            Restoring reactivates the deleted account and forces a password
            reset. A new password link will be emailed to this address.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Button onClick={handleApprove} disabled={approving}>
            {approving ? 'Restoring…' : 'Restore my account'}
          </Button>
          <Button asChild variant="outline">
            <Link href="/login">Cancel</Link>
          </Button>
        </CardContent>
      </Shell>
    );
  }

  if (requested) {
    return (
      <Shell>
        <CardHeader>
          <CardTitle>Check your email</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm text-muted-foreground">
          <p>
            If a deleted account exists for that email, a recovery link has
            been sent. The link expires in one hour.
          </p>
          <Button asChild variant="outline">
            <Link href="/login">Back to sign in</Link>
          </Button>
        </CardContent>
      </Shell>
    );
  }

  return (
    <Shell>
      <CardHeader>
        <CardTitle>Recover a deleted account</CardTitle>
        <CardDescription>
          Enter the email the deleted account used. If it is still free, we
          send a one-hour recovery link.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>
          <Button type="submit" disabled={isSubmitting}>
            Send recovery link
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Remembered your password?{' '}
          <Link href="/login" className="underline underline-offset-4">
            Sign in
          </Link>{' '}
          or{' '}
          <Link
            href="/auth/forgot-password"
            className="underline underline-offset-4"
          >
            reset it
          </Link>
          .
        </p>
      </CardContent>
    </Shell>
  );
}

/** Centered single-card layout shared by both modes. */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">{children}</Card>
    </div>
  );
}
