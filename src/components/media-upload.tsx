"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { MediaAssetView, MediaKind } from "@/lib/types";
import { btn } from "@/lib/ui";

/** Maps a browser MIME type to the media kind the backend accepts. */
export function kindForMime(mime: string): MediaKind {
  if (mime.startsWith("video/")) {
    return "video";
  }
  if (mime.startsWith("image/")) {
    return "image";
  }
  return "file";
}

function putWithProgress(
  url: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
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
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(file);
  });
}

/**
 * Mints a presigned upload, streams the file straight to storage, then
 * confirms it. Videos come back `uploaded` and finish transcoding later;
 * images and files are `ready` immediately.
 */
export async function uploadMediaFile(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<MediaAssetView> {
  const mint = await api.mintUpload({
    kind: kindForMime(file.type),
    filename: file.name,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
  });
  await putWithProgress(mint.uploadUrl, file, onProgress ?? (() => {}));
  return api.completeUpload(mint.assetId);
}

/** Turns any thrown upload error into a toast-safe message. */
export function uploadErrorMessage(err: unknown): string {
  if (err instanceof ApiError || err instanceof Error) {
    return err.message;
  }
  return "Upload failed.";
}

/**
 * A hidden file input plus a button that uploads to the media library.
 *
 * `onUploaded` receives the finished asset, so callers can save its URL or
 * attach it to a lesson without visiting the media page.
 */
export function UploadButton({
  label = "Upload",
  accept,
  onUploaded,
  disabled,
  className,
}: {
  label?: string;
  accept?: string;
  onUploaded: (asset: MediaAssetView) => void | Promise<void>;
  disabled?: boolean;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handle(file: File) {
    setBusy(true);
    try {
      const asset = await uploadMediaFile(file);
      await onUploaded(asset);
    } catch (err) {
      toast.error(uploadErrorMessage(err));
    } finally {
      setBusy(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void handle(file);
          }
        }}
      />
      <button
        type="button"
        className={className ?? btn("secondary", "px-4 py-1.5 text-xs")}
        disabled={busy || disabled}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? "Uploading…" : label}
      </button>
    </>
  );
}
