'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import type { EnrollmentView } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const PAGE_SIZE = 12;

/** My Learning: every active enrollment, newest first. */
export default function LearningPage() {
  const [rows, setRows] = useState<EnrollmentView[] | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.listMyEnrollments({
          page,
          limit: PAGE_SIZE,
        });
        if (!cancelled) {
          setRows(result.page);
          setTotal(result.pagination.total);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load enrollments.',
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page]);

  if (rows === null) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">My Learning</h1>
        <p className="text-sm text-muted-foreground">
          Courses you have access to, newest enrollment first.
        </p>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Nothing enrolled yet</CardTitle>
            <CardDescription>
              Browse the catalogue and enroll when a course becomes available.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/courses">Browse courses</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((enrollment) => (
              <Card key={enrollment.id}>
                <CardHeader>
                  <CardTitle className="text-base">
                    {enrollment.course.title}
                  </CardTitle>
                  <CardDescription>
                    Enrolled{' '}
                    {new Date(enrollment.enrolledAt).toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-2">
                  <div className="flex flex-wrap gap-1">
                    {enrollment.course.status !== 'published' && (
                      <Badge variant="secondary">
                        {enrollment.course.status}
                      </Badge>
                    )}
                    {!enrollment.course.contentAvailable && (
                      <Badge variant="destructive">unavailable</Badge>
                    )}
                  </div>
                  {enrollment.course.contentAvailable ? (
                    <Button asChild size="sm" className="justify-self-start">
                      <Link href={`/courses/${enrollment.course.id}`}>
                        Continue
                      </Link>
                    </Button>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      This course was removed by its author.
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
