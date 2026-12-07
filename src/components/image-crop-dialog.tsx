"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/dialog";
import { btn } from "@/lib/ui";

/** Side of the square crop viewport, in CSS pixels. */
const VIEWPORT = 320;
/** Side of the exported square image, in pixels. */
const OUTPUT = 512;

interface Offset {
  x: number;
  y: number;
}

/**
 * Square cropper: the image always covers the viewport, the reader pans by
 * dragging and zooms with the slider, and the visible square is exported.
 */
export function ImageCropDialog({
  file,
  busy = false,
  onCancel,
  onCropped,
}: {
  file: File;
  busy?: boolean;
  onCancel: () => void;
  onCropped: (blob: Blob) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [src] = useState(() => URL.createObjectURL(file));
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

  useEffect(() => () => URL.revokeObjectURL(src), [src]);

  const ratio = size ? size.width / size.height : 1;
  const baseWidth = ratio >= 1 ? VIEWPORT * ratio : VIEWPORT;
  const baseHeight = ratio >= 1 ? VIEWPORT : VIEWPORT / ratio;
  const drawWidth = baseWidth * scale;
  const drawHeight = baseHeight * scale;

  function clamp(next: Offset, width = drawWidth, height = drawHeight): Offset {
    const limitX = Math.max(0, (width - VIEWPORT) / 2);
    const limitY = Math.max(0, (height - VIEWPORT) / 2);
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
    canvas.width = OUTPUT;
    canvas.height = OUTPUT;
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }
    const factor = OUTPUT / VIEWPORT;
    context.drawImage(
      image,
      (VIEWPORT / 2 + offset.x - drawWidth / 2) * factor,
      (VIEWPORT / 2 + offset.y - drawHeight / 2) * factor,
      drawWidth * factor,
      drawHeight * factor,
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
    <Dialog open title="Crop your photo" onClose={onCancel}>
      <div className="flex flex-col items-center gap-4">
        <div
          className="relative touch-none overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)]"
          style={{ width: VIEWPORT, height: VIEWPORT, maxWidth: "100%" }}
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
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
            className="pointer-events-none absolute select-none"
            style={{
              width: drawWidth,
              height: drawHeight,
              left: VIEWPORT / 2 + offset.x - drawWidth / 2,
              top: VIEWPORT / 2 + offset.y - drawHeight / 2,
              maxWidth: "none",
            }}
          />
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
              setOffset(
                clamp(offset, baseWidth * next, baseHeight * next),
              );
            }}
          />
        </label>

        <p className="text-xs text-[var(--muted)]">
          Drag to move the photo inside the square.
        </p>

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
            {busy ? "Saving…" : "Save photo"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
