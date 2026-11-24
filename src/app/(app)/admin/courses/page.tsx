'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { dollarsToCents, flattenCatalogs, formatPrice, type FlatCatalog } from '@/lib/course';
import type { CourseView, Page } from '@/lib/types';
import type { CourseFormInput } from '@/lib/validators';
import { AdminGate } from '@/components/admin/admin-gate';
import { CourseForm } from '@/components/studio/course-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

export default function AdminCoursesPage() {
  return (
    <AdminGate>
      <CoursesList />
    </AdminGate>
  );
}

function CoursesList() {
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<CourseView> | null>(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.admin.listCourses({
          page,
          limit: 25,
          status: status === 'all' ? undefined : status,
          search: search || undefined,
        });
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load courses.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, status, search]);

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <Button
              key={f.value}
              variant={status === f.value ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => {
                setStatus(f.value);
                setPage(1);
                setLoading(true);
              }}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus />
          Create course
        </Button>
      </div>

      <Input
        placeholder="Search by title, slug or author…"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
          setLoading(true);
        }}
      />

      {loading ? (
        <div className="grid gap-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : data && data.page.length > 0 ? (
        <>
          <ul className="grid gap-2">
            {data.page.map((course) => (
              <li key={course.id}>
                <Link
                  href={`/admin/courses/${course.id}`}
                  className="flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {course.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      by {course.owner.username} · {formatPrice(course.priceCents)}{' '}
                      · {course.enrollmentCount} enrolled
                    </p>
                  </div>
                  <Badge variant={statusBadge(course.status)}>
                    {course.status}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>

          {data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <Button
                variant="outline"
                size="sm"
                disabled={!data.pagination.hasPrevious}
                onClick={() => {
                  setPage(page - 1);
                  setLoading(true);
                }}
              >
                <ChevronLeft />
                Previous
              </Button>
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!data.pagination.hasNext}
                onClick={() => {
                  setPage(page + 1);
                  setLoading(true);
                }}
              >
                Next
                <ChevronRight />
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No courses match the current filters.
          </CardContent>
        </Card>
      )}

      <CreateCourseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => {
          setCreateOpen(false);
          setLoading(true);
          setPage(1);
        }}
      />
    </div>
  );
}

function CreateCourseDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const [ownerId, setOwnerId] = useState('');
  const [catalogs, setCatalogs] = useState<FlatCatalog[]>([]);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const tree = await api.getCatalogTree();
        if (!cancelled) setCatalogs(flattenCatalogs(tree.catalogs));
      } catch {
        if (!cancelled) setCatalogs([]);
      } finally {
        if (!cancelled) setLoadingCatalogs(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(values: CourseFormInput) {
    if (!ownerId.trim()) {
      toast.error('Enter the owner account id.');
      return;
    }
    try {
      await api.admin.createCourse({
        ownerId: ownerId.trim(),
        title: values.title,
        slug: values.slug,
        description: values.description?.trim() || null,
        priceCents: dollarsToCents(values.priceDollars ?? '0'),
        visibility: values.visibility ?? 'public',
        catalogIds: values.catalogIds ?? [],
      });
      toast.success('Course created.');
      setOwnerId('');
      onCreated();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not create the course.',
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-svh overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create course</DialogTitle>
          <DialogDescription>
            Creates a draft owned by any existing account.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="ownerId">Owner account id</Label>
            <Input
              id="ownerId"
              placeholder="UUID of the owning account"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
            />
          </div>
          {loadingCatalogs ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <CourseForm
              catalogs={catalogs}
              submitLabel="Create course"
              onSubmit={handleSubmit}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function statusBadge(status: CourseView['status']) {
  if (status === 'published') return 'default' as const;
  if (status === 'archived') return 'secondary' as const;
  return 'outline' as const;
}
