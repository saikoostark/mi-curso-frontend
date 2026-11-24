'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  File,
  FileVideo,
  Image as ImageIcon,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import { formatBytes, formatDate, statusVariant } from '@/lib/media';
import type { MediaAssetView, MediaKind, Page } from '@/lib/types';
import { UploadDialog } from '@/components/media/upload-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const FILTERS: { value: MediaKind | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  { value: 'video', label: 'Videos' },
  { value: 'image', label: 'Images' },
  { value: 'file', label: 'Files' },
];

export default function MediaPage() {
  const [filter, setFilter] = useState<MediaKind | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<Page<MediaAssetView> | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.listMedia({ page, limit: 25, kind: filter });
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load media.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filter, page, reloadKey]);

  function changeFilter(kind: MediaKind | undefined) {
    setFilter(kind);
    setPage(1);
    setLoading(true);
  }

  function goToPage(p: number) {
    setPage(p);
    setLoading(true);
  }

  function handleUploaded() {
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Media</h1>
          <p className="text-sm text-muted-foreground">
            Your uploaded videos, images, and files.
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <Plus />
          Upload
        </Button>
      </div>

      <div className="flex gap-1">
        {FILTERS.map((f) => (
          <Button
            key={f.label}
            variant={filter === f.value ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => changeFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : data && data.page.length > 0 ? (
        <>
          <ul className="grid gap-2">
            {data.page.map((asset) => (
              <li key={asset.id}>
                <Link
                  href={`/media/${asset.id}`}
                  className="flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/50"
                >
                  <KindIcon kind={asset.kind} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {asset.originalName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(asset.sizeBytes)} ·{' '}
                      {formatDate(asset.createdAt)}
                    </p>
                  </div>
                  <Badge variant={statusVariant(asset.status)}>
                    {asset.status}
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
                onClick={() => goToPage(page - 1)}
              >
                <ChevronLeft />
                Previous
              </Button>
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages} ·{' '}
                {data.pagination.total} items
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!data.pagination.hasNext}
                onClick={() => goToPage(page + 1)}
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
            <p className="text-sm text-muted-foreground">No media yet.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUploadOpen(true)}
            >
              <Plus />
              Upload your first file
            </Button>
          </CardContent>
        </Card>
      )}

      <UploadDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploaded={handleUploaded}
      />
    </div>
  );
}

function KindIcon({ kind }: { kind: MediaKind }) {
  if (kind === 'video') {
    return <FileVideo className="size-5 text-muted-foreground" />;
  }
  if (kind === 'image') {
    return <ImageIcon className="size-5 text-muted-foreground" />;
  }
  return <File className="size-5 text-muted-foreground" />;
}
