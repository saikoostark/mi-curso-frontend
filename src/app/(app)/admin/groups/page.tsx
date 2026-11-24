'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2 } from 'lucide-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { groupSchema, type GroupInput } from '@/lib/validators';
import type { GroupView } from '@/lib/types';
import { AdminGate } from '@/components/admin/admin-gate';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminGroupsPage() {
  return (
    <AdminGate>
      <GroupsList />
    </AdminGate>
  );
}

function GroupsList() {
  const [groups, setGroups] = useState<GroupView[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.admin.listGroups();
        if (!cancelled) setGroups(result.groups);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load groups.',
          );
          setGroups([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function reload() {
    const result = await api.admin.listGroups().catch(() => ({ groups: [] }));
    setGroups(result.groups);
  }

  async function handleDelete(group: GroupView) {
    if (!window.confirm(`Delete group "${group.name}"?`)) return;
    try {
      await api.admin.deleteGroup(group.id);
      toast.success('Group deleted.');
      await reload();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not delete the group.',
      );
    }
  }

  if (groups === null) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="grid gap-6">
      <div className="flex justify-end">
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Create group
        </Button>
      </div>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No groups yet.
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-2">
          {groups.map((group) => (
            <li key={group.id}>
              <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
                <Link href={`/admin/groups/${group.id}`} className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{group.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {group.attributes.length} attributes
                    {group.description ? ` · ${group.description}` : ''}
                  </p>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(group)}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <CreateGroupDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={async () => {
          setCreateOpen(false);
          await reload();
        }}
      />
    </div>
  );
}

function CreateGroupDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GroupInput>({
    resolver: zodResolver(groupSchema),
    defaultValues: { name: '', description: '' },
  });

  async function onSubmit(values: GroupInput) {
    try {
      await api.admin.createGroup({
        name: values.name,
        description: values.description?.trim() || null,
      });
      toast.success('Group created.');
      reset();
      await onCreated();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not create the group.',
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create group</DialogTitle>
          <DialogDescription>
            Groups pool attributes that are granted to every member.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register('name')} />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="description">Description</Label>
            <Input id="description" {...register('description')} />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
