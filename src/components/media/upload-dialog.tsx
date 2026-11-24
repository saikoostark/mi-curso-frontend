'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import {
  formatBytes,
  guessMimeType,
  KIND_ACCEPT,
  KIND_LABEL,
  MEDIA_MAX_BYTES,
} from '@/lib/media';
import type { MediaKind } from '@/lib/types';
import { Button } from '@/components/ui/button';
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
import { Progress } from '@/components/ui/progress';

const KINDS: MediaKind[] = ['video', 'image', 'file'];

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: () => void;
}

export function UploadDialog({
  open,
  onOpenChange,
  onUploaded,
}: UploadDialogProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<MediaKind>('video');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setFile(null);
    setUploading(false);
    setProgress(0);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  function selectKind(next: MediaKind) {
    setKind(next);
    reset();
  }

  function pickFile(next: File | undefined) {
    if (!next) return;
    setError(null);

    const max = MEDIA_MAX_BYTES[kind];
    if (next.size > max) {
      setError(
        `${KIND_LABEL[kind]} is too large (max ${formatBytes(max)}).`,
      );
      setFile(null);
      return;
    }
    if (next.size === 0) {
      setError('That file is empty.');
      setFile(null);
      return;
    }

    const mime = next.type || guessMimeType(next.name) || '';
    const matchesKind =
      kind === 'file'
        ? true
        : kind === 'video'
          ? mime.startsWith('video/')
          : mime.startsWith('image/');
    if (!matchesKind) {
      setError(`That file is not a ${KIND_LABEL[kind].toLowerCase()}.`);
      setFile(null);
      return;
    }

    setFile(next);
  }

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setError(null);
    try {
      // One source of truth for the MIME type: it is both minted and sent as
      // the PUT Content-Type, which the presigned URL signature binds.
      const mimeType =
        file.type || guessMimeType(file.name) || 'application/octet-stream';
      const mint = await api.mintUpload({
        kind,
        filename: file.name,
        mimeType,
        sizeBytes: file.size,
      });
      await uploadBytes(mint.uploadUrl, file, mimeType, setProgress);
      await api.completeUpload(mint.assetId);
      onOpenChange(false);
      reset();
      onUploaded();
      router.push(`/media/${mint.assetId}`);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Upload failed.';
      setError(message);
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload media</DialogTitle>
          <DialogDescription>
            Pick a type, then a file. Bytes upload straight to storage — never
            through the app.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid grid-cols-3 gap-2">
            {KINDS.map((k) => (
              <Button
                key={k}
                type="button"
                variant={kind === k ? 'default' : 'outline'}
                size="sm"
                disabled={uploading}
                onClick={() => selectKind(k)}
              >
                {KIND_LABEL[k]}
              </Button>
            ))}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="upload-file">File</Label>
            <Input
              id="upload-file"
              ref={inputRef}
              type="file"
              accept={KIND_ACCEPT[kind]}
              disabled={uploading}
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </div>

          {file && (
            <p className="truncate text-sm text-muted-foreground">
              {file.name} · {formatBytes(file.size)}
            </p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}

          {uploading && (
            <div className="grid gap-1.5">
              <Progress value={progress} />
              <p className="text-xs text-muted-foreground">
                {progress}% uploaded
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={uploading}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!file || uploading}
            onClick={handleUpload}
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function uploadBytes(
  url: string,
  file: File,
  contentType: string,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed (${xhr.status}).`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.onabort = () => reject(new Error('Upload aborted.'));
    xhr.send(file);
  });
}
