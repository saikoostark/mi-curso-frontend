'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { dollarsToCents, flattenCatalogs, type FlatCatalog } from '@/lib/course';
import type { CourseView } from '@/lib/types';
import type { CourseFormInput } from '@/lib/validators';
import { CourseForm } from '@/components/studio/course-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export default function EditCoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <EditCourse id={id} />
  );
}

function EditCourse({ id }: { id: string }) {
  const router = useRouter();
  const [course, setCourse] = useState<CourseView | null>(null);
  const [catalogs, setCatalogs] = useState<FlatCatalog[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [courseData, tree] = await Promise.all([
          api.getCourse(id),
          api.getCatalogTree().catch(() => ({ catalogs: [] })),
        ]);
        if (cancelled) return;
        setCourse(courseData);
        setCatalogs(flattenCatalogs(tree.catalogs));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : 'Could not load this course.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleSubmit(values: CourseFormInput) {
    try {
      const updated = await api.updateCourse(id, {
        title: values.title,
        slug: values.slug,
        description: values.description?.trim() || null,
        priceCents: dollarsToCents(values.priceDollars ?? '0'),
        visibility: values.visibility ?? 'public',
        catalogIds: values.catalogIds ?? [],
      });
      setCourse(updated);
      toast.success('Course updated.');
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not update the course.',
      );
    }
  }

  async function changeStatus(next: CourseView['status']) {
    try {
      const updated = await api.updateCourse(id, { status: next });
      setCourse(updated);
      toast.success(
        next === 'published' ? 'Course published.' : `Course marked ${next}.`,
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not change the status.',
      );
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      'Delete this course? This cannot be undone.',
    );
    if (!confirmed) return;
    try {
      await api.deleteCourse(id);
      toast.success('Course deleted.');
      router.push('/studio/courses');
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not delete the course.',
      );
    }
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!course || catalogs === null) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="grid gap-1">
              <CardTitle>{course.title}</CardTitle>
              <CardDescription>/{course.slug}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/studio/courses/${course.id}/curriculum`}>
                  Curriculum
                </Link>
              </Button>
              <Badge variant="outline">{course.status}</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-1.5 sm:w-64">
            <Label>Status</Label>
            <Select value={course.status} onValueChange={changeStatus}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <CourseForm
            catalogs={catalogs}
            submitLabel="Save changes"
            onSubmit={handleSubmit}
            initial={{
              title: course.title,
              slug: course.slug,
              description: course.description ?? '',
              priceCents: course.priceCents,
              visibility: course.visibility,
              catalogIds: course.catalogs.map((c) => c.id),
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danger zone</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            Deleting a course soft-deletes it and its curriculum. This cannot be
            undone.
          </p>
          <Button variant="destructive" className="w-fit" onClick={handleDelete}>
            Delete course
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
