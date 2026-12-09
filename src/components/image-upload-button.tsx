"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImageCropDialog } from "@/components/image-crop-dialog";
import { uploadErrorMessage, uploadMediaFile } from "@/components/media-upload";
import { btn } from "@/lib/ui";

/**
 * Image picker with the crop step built in: choose a file, frame the part you
 * want at the exact aspect ratio the page shows, then upload the result.
 *
 * Used for course covers and lesson thumbnails so both surfaces share one
 * upload flow instead of scattered `<input type="file">` copies.
 */
export function ImageUploadButton({
  value,
  onChange,
  onRemove,
  aspectRatio,
  outputWidth,
  outputHeight,
  title,
  hint,
  label,
  previewClassName = "w-40",
  disabled,
}: {
  value?: string | null;
  onChange: (url: string) => void;
  onRemove?: () => void;
  aspectRatio: number;
  outputWidth: number;
  outputHeight: number;
  title: string;
  hint?: string;
  label?: string;
  /** Width of the preview; the height follows `aspectRatio`. */
  previewClassName?: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function upload(blob: Blob) {
    setBusy(true);
    try {
      const asset = await uploadMediaFile(
        new File([blob], "image.jpg", { type: "image/jpeg" }),
      );
      if (asset.publicUrl) {
        onChange(asset.publicUrl);
        toast.success("Image uploaded.");
      }
    } catch (err) {
      toast.error(uploadErrorMessage(err));
    } finally {
      setBusy(false);
      setFile(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        className={`${previewClassName} shrink-0 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]`}
        style={{ aspectRatio }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center text-center text-[10px] text-[var(--muted)]">
            No image
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            if (picked) {
              setFile(picked);
            }
            e.target.value = "";
          }}
        />
        <button
          type="button"
          className={btn("secondary", "px-4 py-1.5 text-xs")}
          disabled={busy || disabled}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Uploading…" : (label ?? (value ? "Replace image" : "Upload image"))}
        </button>
        {value && onRemove ? (
          <button
            type="button"
            className={btn("ghost", "px-3 py-1.5 text-xs text-red-500")}
            disabled={busy}
            onClick={onRemove}
          >
            Remove
          </button>
        ) : null}
        <p className="w-full text-xs text-[var(--muted)]">
          {outputWidth} × {outputHeight} px crop. You can zoom and move the
          picture before it uploads.
        </p>
      </div>

      {file ? (
        <ImageCropDialog
          file={file}
          aspectRatio={aspectRatio}
          outputWidth={outputWidth}
          outputHeight={outputHeight}
          title={title}
          hint={hint}
          saveLabel="Upload crop"
          busy={busy}
          onCancel={() => setFile(null)}
          onCropped={(blob) => void upload(blob)}
        />
      ) : null}
    </div>
  );
}
