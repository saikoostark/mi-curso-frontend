'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import {
  formatBytes,
  formatDate,
  KIND_LABEL,
  statusVariant,
} from '@/lib/media';
import type { MediaAssetView } from '@/lib/types';
import { VideoPlayer } from '@/components/media/video-player';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

const PROCESSING_STATUSES = ['pending', 'uploaded', 'processing'] as const;

export default function MediaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [asset, setAsset] = useState<MediaAssetView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.getMedia(id);
        if (!cancelled) {
          setAsset(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Could not load this media.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    const status = asset?.status;
    if (
      !status ||
      !PROCESSING_STATUSES.includes(
        status as (typeof PROCESSING_STATUSES)[number],
      )
    ) {
      return;
    }
    const timer = setInterval(() => {
      void (async () => {
        try {
          const result = await api.getMedia(id);
          setAsset(result);
        } catch (err) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Could not load this media.',
          );
        }
      })();
    }, 2000);
    return () => clearInterval(timer);
  }, [asset?.status, id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.deleteMedia(id);
      toast.success('Media deleted');
      router.push('/media');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Delete failed.');
      setDeleting(false);
    }
  }

  if (error) {
    return (
      <div className="grid gap-4">
        <Alert variant="destructive">
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/media">
            <ArrowLeft />
            Back to media
          </Link>
        </Button>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="aspect-video w-full" />
      </div>
    );
  }

  const processing = PROCESSING_STATUSES.includes(
    asset.status as (typeof PROCESSING_STATUSES)[number],
  );

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between gap-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/media">
            <ArrowLeft />
            Back
          </Link>
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={deleting}
          onClick={handleDelete}
        >
          <Trash2 />
          Delete
        </Button>
      </div>

      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="truncate text-xl font-semibold">
            {asset.originalName}
          </h1>
          <Badge variant={statusVariant(asset.status)}>{asset.status}</Badge>
          <Badge variant="outline">{KIND_LABEL[asset.kind]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {formatBytes(asset.sizeBytes)} · uploaded {formatDate(asset.createdAt)}
          {asset.durationSeconds != null &&
            ` · ${formatDuration(asset.durationSeconds)}`}
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-4 pt-6">
          {processing && (
            <div className="grid gap-1.5">
              <Progress value={asset.progress} />
              <p className="text-xs text-muted-foreground">
                {asset.status === 'pending'
                  ? 'Waiting for the upload to finish…'
                  : asset.status === 'uploaded'
                    ? 'Queued for processing…'
                    : `Processing… ${asset.progress}%`}
              </p>
            </div>
          )}

          {asset.status === 'ready' &&
            asset.kind === 'video' &&
            asset.playbackUrl && <VideoPlayer src={asset.playbackUrl} />}

          {asset.status === 'ready' &&
            asset.kind === 'image' &&
            asset.publicUrl && (
              // Plain <img>: SeaweedFS URLs are local-IP, so next/image is skipped.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={asset.publicUrl}
                alt={asset.originalName}
                className="max-h-96 w-full rounded-lg bg-muted object-contain"
              />
            )}

          {asset.status === 'ready' &&
            asset.kind === 'file' &&
            asset.publicUrl && (
              <Button asChild className="w-fit">
                <a href={asset.publicUrl} download={asset.originalName}>
                  <Download />
                  Download
                </a>
              </Button>
            )}

          {asset.status === 'failed' && (
            <Alert variant="destructive">
              <AlertTitle>Processing failed</AlertTitle>
              <AlertDescription>
                {asset.errorMessage ?? 'Unknown error.'}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
