'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { formatPrice } from '@/lib/course';
import type { CatalogTreeNode, CourseView, Page } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const SORTS = [
  { value: 'publishedAt:desc', label: 'Newest' },
  { value: 'publishedAt:asc', label: 'Oldest' },
  { value: 'title:asc', label: 'Title A–Z' },
  { value: 'priceCents:asc', label: 'Price: low to high' },
  { value: 'priceCents:desc', label: 'Price: high to low' },
];

export default function CoursesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <CoursesBrowser />
    </Suspense>
  );
}

function CoursesBrowser() {
  const searchParams = useSearchParams();
  const catalogId = searchParams.get('catalogId') ?? undefined;

  const [catalogName, setCatalogName] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('publishedAt:desc');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page<CourseView> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [sortField, order] = sort.split(':');
        const result = await api.listPublicCourses({
          page,
          limit: 12,
          catalogId,
          search: search || undefined,
          sort: sortField,
          order,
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
  }, [catalogId, page, sort, search]);

  useEffect(() => {
    if (!catalogId) return;
    let cancelled = false;
    (async () => {
      try {
        const tree = await api.getCatalogTree();
        if (!cancelled) setCatalogName(findCatalogName(tree.catalogs, catalogId));
      } catch {
        // The category label is cosmetic; the list still filters correctly.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [catalogId]);

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
    setLoading(true);
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {catalogId
            ? `${catalogName ?? 'Category'} courses`
            : 'Browse courses'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {catalogId
            ? 'Courses in this category and its sub-categories.'
            : 'Published courses across all categories.'}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <Input
          placeholder="Search by title, slug or author…"
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
        />
        <Select
          value={sort}
          onValueChange={(value) => {
            setSort(value);
            setPage(1);
            setLoading(true);
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((entry) => (
              <SelectItem key={entry.value} value={entry.value}>
                {entry.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : data && data.page.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.page.map((course) => (
              <Link key={course.id} href={`/courses/${course.id}`}>
                <Card className="h-full transition-colors hover:bg-muted/50">
                  <CardContent className="grid gap-2 pt-4">
                    <p className="font-medium">{course.title}</p>
                    {course.description && (
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {course.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <span>By {course.owner.username}</span>
                      <span>·</span>
                      <span>{formatPrice(course.priceCents)}</span>
                      <span>·</span>
                      <span>{course.enrollmentCount} enrolled</span>
                    </div>
                    {course.catalogs.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {course.catalogs.map((catalog) => (
                          <Badge key={catalog.id} variant="secondary">
                            {catalog.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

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
                Page {data.pagination.page} of {data.pagination.totalPages} ·{' '}
                {data.pagination.total} courses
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
            No published courses{search ? ' match your search' : ' yet'}.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function findCatalogName(nodes: CatalogTreeNode[], id: string): string | null {
  for (const node of nodes) {
    if (node.id === id) return node.name;
    const child = findCatalogName(node.children, id);
    if (child) return child;
  }
  return null;
}
