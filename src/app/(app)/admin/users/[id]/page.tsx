'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import {
  adminUpdateUserSchema,
  type AdminUpdateUserInput,
} from '@/lib/validators';
import type { AttributeView, UserView } from '@/lib/types';
import { AdminGate } from '@/components/admin/admin-gate';
import { Badge } from '@/components/ui/badge';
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
import { Textarea } from '@/components/ui/textarea';

export default function AdminUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <AdminGate>
      <UserDetail id={id} />
    </AdminGate>
  );
}

function UserDetail({ id }: { id: string }) {
  const [user, setUser] = useState<UserView | null>(null);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const [userData, attrData] = await Promise.all([
        api.admin.getUser(id, true),
        api.admin.listAttributes().catch(() => ({ attributes: [] })),
      ]);
      setUser(userData);
      setAttributes(attrData.attributes);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load this user.',
      );
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [userData, attrData] = await Promise.all([
          api.admin.getUser(id, true),
          api.admin.listAttributes().catch(() => ({ attributes: [] })),
        ]);
        if (cancelled) return;
        setUser(userData);
        setAttributes(attrData.attributes);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : 'Could not load this user.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!user) {
    return <Skeleton className="h-96 w-full" />;
  }

  async function handleDelete() {
    if (!window.confirm('Soft-delete this account?')) return;
    setBusy(true);
    try {
      await api.admin.deleteUser(id);
      toast.success('User deleted.');
      await load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not delete the user.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore() {
    if (!window.confirm('Restore this account?')) return;
    setBusy(true);
    try {
      const restored = await api.admin.restoreUser(id, {});
      setUser(restored);
      toast.success('User restored.');
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not restore the user.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function grantAttribute(key: string) {
    try {
      await api.admin.grantUserAttribute(id, key);
      toast.success(`Attribute "${key}" granted.`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not grant the attribute.',
      );
    }
  }

  async function revokeAttribute(key: string) {
    try {
      await api.admin.revokeUserAttribute(id, key);
      toast.success(`Attribute "${key}" revoked.`);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Could not revoke the attribute.',
      );
    }
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>{user.username}</CardTitle>
            {user.isSuperuser && <Badge>superuser</Badge>}
            {user.deletedAt && <Badge variant="destructive">deleted</Badge>}
          </div>
          <CardDescription>
            {user.email} · created {new Date(user.createdAt).toLocaleDateString()}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {user.deletedAt ? (
            <Button size="sm" onClick={handleRestore} disabled={busy}>
              Restore account
            </Button>
          ) : (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={busy}
            >
              Delete account
            </Button>
          )}
        </CardContent>
      </Card>

      <EditUserForm user={user} onSaved={setUser} />

      {attributes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Attributes</CardTitle>
            <CardDescription>
              Direct grants; both actions are idempotent.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {attributes.map((attr) => (
              <div
                key={attr.key}
                className="flex items-center gap-3 rounded-lg border px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm">{attr.key}</p>
                  <p className="text-xs text-muted-foreground">
                    {attr.description}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => grantAttribute(attr.key)}
                >
                  Grant
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => revokeAttribute(attr.key)}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Button asChild variant="ghost" className="w-fit">
        <Link href="/admin/users">Back to users</Link>
      </Button>
    </div>
  );
}

function EditUserForm({
  user,
  onSaved,
}: {
  user: UserView;
  onSaved: (user: UserView) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminUpdateUserInput>({
    resolver: zodResolver(adminUpdateUserSchema),
    defaultValues: {
      email: user.email,
      username: user.username,
      firstName: user.firstName ?? '',
      lastName: user.lastName ?? '',
      phone: user.phone ?? '',
      bio: user.bio ?? '',
      avatarUrl: user.avatarUrl ?? '',
    },
  });

  async function onEdit(values: AdminUpdateUserInput) {
    try {
      const updated = await api.admin.updateUser(user.id, {
        email: values.email,
        username: values.username,
        firstName: values.firstName || null,
        lastName: values.lastName || null,
        phone: values.phone || null,
        bio: values.bio || null,
        avatarUrl: values.avatarUrl || null,
      });
      onSaved(updated);
      toast.success('User updated.');
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not update the user.',
      );
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit account</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onEdit)} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" {...register('email')} />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="username">Username</Label>
              <Input id="username" {...register('username')} />
              {errors.username && (
                <p className="text-sm text-destructive">
                  {errors.username.message}
                </p>
              )}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" {...register('firstName')} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" {...register('lastName')} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" {...register('phone')} />
            {errors.phone && (
              <p className="text-sm text-destructive">{errors.phone.message}</p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" rows={3} {...register('bio')} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="avatarUrl">Avatar URL</Label>
            <Input id="avatarUrl" type="url" {...register('avatarUrl')} />
            {errors.avatarUrl && (
              <p className="text-sm text-destructive">
                {errors.avatarUrl.message}
              </p>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              Save
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
