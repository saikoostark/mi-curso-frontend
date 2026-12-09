"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/dialog";
import { btn } from "@/lib/ui";

/** Width of the crop frame, in CSS pixels. Height follows the aspect ratio. */
const FRAME_WIDTH = 400;

interface Offset {
  x: number;
  y: number;
}

/**
 * Crop dialog for every uploaded image: avatars (1:1), course covers and
 * lesson thumbnails (16:9).
 *
 * The image always covers the frame, the reader pans by dragging and zooms with
 * the slider, and exactly the visible frame is exported at the requested size.
 * The aspect ratio and output size are props, so each surface shows the part of
 * the picture that will really be displayed.
 */
export function ImageCropDialog({
  file,
  aspectRatio = 1,
  outputWidth = 512,
  outputHeight = 512,
  title = "Crop your photo",
  saveLabel = "Save photo",
  hint,
  busy = false,
  onCancel,
  onCropped,
}: {
  file: File;
  /** Frame shape; `16 / 9` for covers and thumbnails, `1` for avatars. */
  aspectRatio?: number;
  outputWidth?: number;
  outputHeight?: number;
  title?: string;
  saveLabel?: string;
  /** Extra line under the frame, e.g. the target size of the cover. */
  hint?: string;
  busy?: boolean;
  onCancel: () => void;
  onCropped: (blob: Blob) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  // A data URL avoids the object-URL revoke race: React StrictMode runs the
  // cleanup of a mount effect immediately, which used to blank the preview.
  const [src, setSrc] = useState<string | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const drag = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origin: Offset;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = () => {
      if (!cancelled) {
        setSrc(typeof reader.result === "string" ? reader.result : null);
      }
    };
    reader.onerror = () => {
      if (!cancelled) {
        setSrc(null);
      }
    };
    reader.readAsDataURL(file);
    return () => {
      cancelled = true;
    };
  }, [file]);

  const frameWidth = FRAME_WIDTH;
  const frameHeight = Math.round(FRAME_WIDTH / aspectRatio);

  const ratio = size ? size.width / size.height : aspectRatio;
  // At scale 1 the image covers the frame: one side matches the frame and the
  // other overflows, which is what makes panning possible.
  const baseWidth = ratio >= aspectRatio ? frameHeight * ratio : frameWidth;
  const baseHeight = ratio >= aspectRatio ? frameHeight : frameWidth / ratio;
  const drawWidth = baseWidth * scale;
  const drawHeight = baseHeight * scale;

  function clamp(next: Offset, width = drawWidth, height = drawHeight): Offset {
    const limitX = Math.max(0, (width - frameWidth) / 2);
    const limitY = Math.max(0, (height - frameHeight) / 2);
    return {
      x: Math.min(limitX, Math.max(-limitX, next.x)),
      y: Math.min(limitY, Math.max(-limitY, next.y)),
    };
  }

  function exportCrop() {
    const image = imgRef.current;
    if (!image) {
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }
    const scaleX = outputWidth / frameWidth;
    const scaleY = outputHeight / frameHeight;
    // Draw the same rectangle the reader sees, in destination pixels. The
    // 5-argument form lets the browser map the image's natural pixels for us.
    context.drawImage(
      image,
      outputWidth / 2 + (offset.x - drawWidth / 2) * scaleX,
      outputHeight / 2 + (offset.y - drawHeight / 2) * scaleY,
      drawWidth * scaleX,
      drawHeight * scaleY,
    );
    canvas.toBlob(
      (blob) => {
        if (blob) {
          onCropped(blob);
        }
      },
      "image/jpeg",
      0.9,
    );
  }

  return (
    <Dialog open title={title} onClose={onCancel}>
      <div className="flex flex-col items-center gap-4">
        <div
          className="relative touch-none overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]"
          style={{ width: frameWidth, height: frameHeight, maxWidth: "100%" }}
          onPointerDown={(e) => {
            if (!size) {
              return;
            }
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              origin: offset,
            };
          }}
          onPointerMove={(e) => {
            const current = drag.current;
            if (!current || current.pointerId !== e.pointerId) {
              return;
            }
            setOffset(
              clamp({
                x: current.origin.x + (e.clientX - current.startX),
                y: current.origin.y + (e.clientY - current.startY),
              }),
            );
          }}
          onPointerUp={(e) => {
            if (drag.current?.pointerId === e.pointerId) {
              drag.current = null;
            }
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) =>
                setSize({
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                })
              }
              className="pointer-events-none absolute max-w-none select-none"
              style={{
                width: drawWidth,
                height: drawHeight,
                left: frameWidth / 2 + offset.x - drawWidth / 2,
                top: frameHeight / 2 + offset.y - drawHeight / 2,
              }}
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center text-xs text-[var(--muted)]">
              Loading image…
            </span>
          )}
          <div className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-[var(--accent)]/60" />
        </div>

        <label className="w-full text-xs text-[var(--muted)]">
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={scale}
            className="mt-1 w-full accent-[var(--accent)]"
            onChange={(e) => {
              const next = Number(e.target.value);
              setScale(next);
              setOffset(clamp(offset, baseWidth * next, baseHeight * next));
            }}
          />
        </label>

        <p className="text-center text-xs text-[var(--muted)]">
          Drag to move the photo inside the frame.
        </p>
        <p className="text-center text-xs font-semibold text-[var(--muted)]">
          Output: {outputWidth} × {outputHeight} px
          {aspectRatio === 1 ? " (square)" : ` (${aspectRatio.toFixed(2)}:1)`}
        </p>
        {hint ? (
          <p className="text-center text-xs text-[var(--muted)]">{hint}</p>
        ) : null}

        <div className="flex w-full justify-end gap-3">
          <button
            type="button"
            className={btn("secondary")}
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className={btn("primary")}
            onClick={exportCrop}
            disabled={busy || !size}
          >
            {busy ? "Saving…" : saveLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
