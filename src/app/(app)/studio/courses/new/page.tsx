'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { dollarsToCents, flattenCatalogs, type FlatCatalog } from '@/lib/course';
import type { CourseFormInput } from '@/lib/validators';
import { CourseForm } from '@/components/studio/course-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function NewCoursePage() {
  return (
    <NewCourseForm />
  );
}

function NewCourseForm() {
  const router = useRouter();
  const [catalogs, setCatalogs] = useState<FlatCatalog[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const tree = await api.getCatalogTree();
        if (!cancelled) setCatalogs(flattenCatalogs(tree.catalogs));
      } catch {
        if (!cancelled) setCatalogs([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(values: CourseFormInput) {
    try {
      const course = await api.createCourse({
        title: values.title,
        slug: values.slug,
        description: values.description?.trim() || null,
        priceCents: dollarsToCents(values.priceDollars ?? '0'),
        visibility: values.visibility ?? 'public',
        catalogIds: values.catalogIds ?? [],
      });
      toast.success('Course created.');
      router.push(`/studio/courses/${course.id}`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not create the course.',
      );
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>New course</CardTitle>
        <CardDescription>
          Drafts are invisible to the public until you publish them.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {catalogs === null ? (
          <Skeleton className="h-72 w-full" />
        ) : (
          <CourseForm
            catalogs={catalogs}
            submitLabel="Create course"
            onSubmit={handleSubmit}
          />
        )}
      </CardContent>
    </Card>
  );
}
