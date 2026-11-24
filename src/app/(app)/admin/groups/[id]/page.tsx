'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { groupSchema, type GroupInput } from '@/lib/validators';
import type { AttributeView, GroupDetail, UserView } from '@/lib/types';
import { AdminGate } from '@/components/admin/admin-gate';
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

export default function AdminGroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <AdminGate>
      <GroupDetailView id={id} />
    </AdminGate>
  );
}

function GroupDetailView({ id }: { id: string }) {
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [attributes, setAttributes] = useState<AttributeView[]>([]);
  const [members, setMembers] = useState<Map<string, UserView | null>>(
    new Map(),
  );
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const [groupData, attrData] = await Promise.all([
        api.admin.getGroup(id),
        api.admin.listAttributes().catch(() => ({ attributes: [] })),
      ]);
      setGroup(groupData);
      setAttributes(attrData.attributes);
      const resolved = new Map<string, UserView | null>();
      await Promise.all(
        groupData.members.map(async (memberId) => {
          const member = await api.admin.getUser(memberId).catch(() => null);
          resolved.set(memberId, member);
        }),
      );
      setMembers(resolved);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load this group.',
      );
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [groupData, attrData] = await Promise.all([
          api.admin.getGroup(id),
          api.admin.listAttributes().catch(() => ({ attributes: [] })),
        ]);
        if (cancelled) return;
        setGroup(groupData);
        setAttributes(attrData.attributes);
        const resolved = new Map<string, UserView | null>();
        await Promise.all(
          groupData.members.map(async (memberId) => {
            const member = await api.admin.getUser(memberId).catch(() => null);
            resolved.set(memberId, member);
          }),
        );
        if (cancelled) return;
        setMembers(resolved);
        setError(null);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : 'Could not load this group.',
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

  if (!group) {
    return <Skeleton className="h-96 w-full" />;
  }

  async function toggleAttribute(key: string) {
    const attached = group!.attributes.includes(key);
    try {
      const result = attached
        ? await api.admin.detachGroupAttribute(id, key)
        : await api.admin.attachGroupAttribute(id, key);
      setGroup({ ...group!, attributes: result.attributes });
      toast.success(attached ? 'Attribute detached.' : 'Attribute attached.');
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Could not change the attribute.',
      );
    }
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{group.name}</CardTitle>
          <CardDescription>{group.description}</CardDescription>
        </CardHeader>
      </Card>

      <EditGroupForm group={group} onSaved={setGroup} />

      <Card>
        <CardHeader>
          <CardTitle>Attributes</CardTitle>
          <CardDescription>
            Attached attributes are granted to every member.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          {attributes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No attribute catalog available.
            </p>
          ) : (
            attributes.map((attr) => {
              const attached = group.attributes.includes(attr.key);
              return (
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
                    variant={attached ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => toggleAttribute(attr.key)}
                  >
                    {attached ? 'Detach' : 'Attach'}
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <MembersCard group={group} members={members} onChange={load} />

      <Button asChild variant="ghost" className="w-fit">
        <Link href="/admin/groups">Back to groups</Link>
      </Button>
    </div>
  );
}

function EditGroupForm({
  group,
  onSaved,
}: {
  group: GroupDetail;
  onSaved: (group: GroupDetail) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GroupInput>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      name: group.name,
      description: group.description ?? '',
    },
  });

  async function onSubmit(values: GroupInput) {
    try {
      const updated = await api.admin.updateGroup(group.id, {
        name: values.name,
        description: values.description?.trim() || null,
      });
      onSaved({ ...group, ...updated });
      toast.success('Group updated.');
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not update the group.',
      );
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit group</CardTitle>
      </CardHeader>
      <CardContent>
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

function MembersCard({
  group,
  members,
  onChange,
}: {
  group: GroupDetail;
  members: Map<string, UserView | null>;
  onChange: () => Promise<void>;
}) {
  const [newMemberId, setNewMemberId] = useState('');
  const [busy, setBusy] = useState(false);

  async function addMember() {
    const userId = newMemberId.trim();
    if (!userId) {
      toast.error('Enter the user id to add.');
      return;
    }
    setBusy(true);
    try {
      await api.admin.addGroupMember(group.id, userId);
      toast.success('Member added.');
      setNewMemberId('');
      await onChange();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not add the member.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(userId: string) {
    setBusy(true);
    try {
      await api.admin.removeGroupMember(group.id, userId);
      toast.success('Member removed.');
      await onChange();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not remove the member.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Members</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="flex gap-2">
          <Input
            placeholder="User id to add"
            value={newMemberId}
            onChange={(e) => setNewMemberId(e.target.value)}
          />
          <Button onClick={addMember} disabled={busy}>
            Add
          </Button>
        </div>
        {group.members.length === 0 ? (
          <p className="text-sm text-muted-foreground">No members.</p>
        ) : (
          <ul className="grid gap-2">
            {group.members.map((memberId) => {
              const member = members.get(memberId);
              return (
                <li
                  key={memberId}
                  className="flex items-center gap-3 rounded-lg border px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {member?.username ?? memberId}
                    </p>
                    {member && (
                      <p className="text-xs text-muted-foreground">
                        {member.email}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeMember(memberId)}
                    disabled={busy}
                  >
                    Remove
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
