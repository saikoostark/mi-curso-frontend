'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { formatPrice } from '@/lib/course';
import type { CourseView, Page } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

export default function StudioCoursesPage() {
  return (
    <CoursesList />
  );
}

function CoursesList() {
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<CourseView> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.listMyCourses({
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

  function changeFilter(next: string) {
    setStatus(next);
    setPage(1);
    setLoading(true);
  }

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="grid gap-1">
          <div className="flex gap-1">
            {FILTERS.map((f) => (
              <Button
                key={f.value}
                variant={status === f.value ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => changeFilter(f.value)}
              >
                {f.label}
              </Button>
            ))}
          </div>
        </div>
        <Button asChild>
          <Link href="/studio/courses/new">
            <Plus />
            New course
          </Link>
        </Button>
      </div>

      <Input
        placeholder="Search your courses…"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
          setLoading(true);
        }}
      />

      {loading ? (
        <div className="grid gap-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : data && data.page.length > 0 ? (
        <>
          <ul className="grid gap-2">
            {data.page.map((course) => (
              <li key={course.id}>
                <Link
                  href={`/studio/courses/${course.id}`}
                  className="flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {course.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      /{course.slug} · {formatPrice(course.priceCents)} ·{' '}
                      {course.enrollmentCount} enrolled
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
          <CardContent className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-sm text-muted-foreground">No courses yet.</p>
            <Button asChild variant="outline" size="sm">
              <Link href="/studio/courses/new">
                <Plus />
                Create your first course
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function statusBadge(status: CourseView['status']) {
  if (status === 'published') return 'default' as const;
  if (status === 'archived') return 'secondary' as const;
  return 'outline' as const;
}
