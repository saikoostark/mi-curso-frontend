'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import type { PendingEmailChange } from '@/lib/types';
import {
  changeEmailSchema,
  type ChangeEmailInput,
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
import { Skeleton } from '@/components/ui/skeleton';

export default function EmailPage() {
  const [pending, setPending] = useState<PendingEmailChange | null | undefined>(
    undefined,
  );
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangeEmailInput>({
    resolver: zodResolver(changeEmailSchema),
  });

  async function load() {
    try {
      setPending(await api.getPendingEmail());
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not load email state.',
      );
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.getPendingEmail();
        if (!cancelled) setPending(result);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load email state.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await api.changeEmail(values);
      reset();
      await load();
      toast.success('Check your current inbox to approve the change.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Change failed.');
    }
  });

  async function cancel() {
    try {
      await api.cancelEmailChange();
      await load();
      toast.success('Pending change cancelled.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Cancel failed.');
    }
  }

  if (pending === undefined) {
    return <Skeleton className="h-40 w-full" />;
  }

  return (
    <div className="grid gap-6">
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>Email address</CardTitle>
          <CardDescription>
            Changing your email requires approving from your current address.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {pending ? (
            <div className="grid gap-3 text-sm">
              <p>
                Pending change to{' '}
                <span className="font-medium">{pending.newEmail}</span>.
              </p>
              <p className="text-xs text-muted-foreground">
                Expires {new Date(pending.expiresAt).toLocaleString()}.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-fit"
                onClick={cancel}
              >
                Cancel change
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="email">New email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="password">Current password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-sm text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>
              <Button type="submit" disabled={isSubmitting}>
                Request change
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
