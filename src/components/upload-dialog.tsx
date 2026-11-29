"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { MediaKind } from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { Field, btn, inputCls } from "@/lib/ui";

function kindFor(mime: string): MediaKind {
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

export type UploadTransport = (
  url: string,
  file: File,
  onProgress: (percent: number) => void,
) => Promise<void>;

export function UploadDialog({
  open,
  onClose,
  onUploaded,
  uploadFile = putWithProgress,
}: {
  open: boolean;
  onClose: () => void;
  onUploaded: () => void;
  /** Composition seam: the default PUTs via XHR; tests inject their own. */
  uploadFile?: UploadTransport;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<"idle" | "uploading" | "processing">(
    "idle",
  );
  const [percent, setPercent] = useState(0);

  async function handleFile(file: File) {
    setBusy(true);
    setStage("uploading");
    setPercent(0);
    try {
      const mint = await api.mintUpload({
        kind: kindFor(file.type),
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
      });
      await uploadFile(mint.uploadUrl, file, setPercent);
      setStage("processing");
      await api.completeUpload(mint.assetId);
      toast.success(
        "Upload complete — transcoding runs in the background; watch progress in the library.",
      );
      onUploaded();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Upload failed.",
      );
    } finally {
      setBusy(false);
      setStage("idle");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <Dialog open={open} title="Upload media" onClose={onClose}>
      <Field label="File (video transcodes to HLS automatically)">
        <input
          ref={inputRef}
          type="file"
          className={inputCls}
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleFile(file);
            }
          }}
        />
      </Field>
      {stage === "uploading" ? (
        <div className="mt-4">
          <div className="h-2 overflow-hidden rounded-full bg-[var(--line)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Uploading… {percent}%
          </p>
        </div>
      ) : stage === "processing" ? (
        <p className="mt-4 text-sm text-[var(--muted)]">
          Finalizing asset…
        </p>
      ) : null}
      <div className="mt-5 flex justify-end">
        <button className={btn("secondary")} onClick={onClose} disabled={busy}>
          Close
        </button>
      </div>
    </Dialog>
  );
}
