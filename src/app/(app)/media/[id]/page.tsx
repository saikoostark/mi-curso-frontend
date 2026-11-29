"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, api } from "@/lib/api";
import type { MediaAssetView } from "@/lib/types";
import { HlsPlayer } from "@/components/hls-player";
import { btn, cardCls, chipCls } from "@/lib/ui";

export default function MediaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [asset, setAsset] = useState<MediaAssetView | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { id } = await params;
      try {
        const data = await api.getMedia(id);
        if (!cancelled) {
          setAsset(data);
        }
      } catch {
        if (!cancelled) {
          setMissing(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params]);

  // Keep refreshing while transcoding so the player appears when ready.
  useEffect(() => {
    if (
      !asset ||
      (asset.status !== "processing" && asset.status !== "uploaded")
    ) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const fresh = await api.getMedia(asset.id);
        setAsset(fresh);
      } catch (err) {
        if (err instanceof ApiError) {
          setAsset(null);
          setMissing(true);
        }
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [asset]);

  if (missing) {
    return (
      <div className={`${cardCls} px-8 py-16 text-center`}>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold">
          Asset not found
        </h1>
        <Link href="/media" className={btn("primary", "mt-6")}>
          Back to library
        </Link>
      </div>
    );
  }

  if (!asset) {
    return <div className={`${cardCls} h-72 animate-pulse opacity-60`} />;
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/media" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
        ← Library
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          {asset.originalName}
        </h1>
        <span className={chipCls}>{asset.kind}</span>
        <span className={chipCls}>{asset.status}</span>
      </div>
      <p className="mt-2 text-sm text-[var(--muted)]">
        {(asset.sizeBytes / 1024 / 1024).toFixed(1)} MB · {asset.mimeType}
        {asset.durationSeconds
          ? ` · ${Math.round(asset.durationSeconds)} s`
          : ""}
      </p>

      {asset.errorMessage ? (
        <div className="mt-6 rounded-2xl border border-red-500/40 p-5 text-sm text-red-500">
          Worker reported: {asset.errorMessage}
        </div>
      ) : null}

      {asset.status === "processing" || asset.status === "uploaded" ? (
        <div className="mt-8">
          <div className="h-2 overflow-hidden rounded-full bg-[var(--line)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] transition-all"
              style={{ width: `${asset.progress}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Transcoding to adaptive HLS… {asset.progress}%
          </p>
        </div>
      ) : null}

      {asset.status === "ready" && asset.kind === "video" && asset.playbackUrl ? (
        <div className="mt-8">
          <HlsPlayer src={asset.playbackUrl} title={asset.originalName} />
        </div>
      ) : asset.status === "ready" && asset.kind === "image" && asset.publicUrl ? (
        <img
          src={asset.publicUrl}
          alt={asset.originalName}
          className="mt-8 max-h-[70vh] w-auto rounded-2xl border border-[var(--line)]"
        />
      ) : asset.status === "ready" && asset.publicUrl ? (
        <a
          href={asset.publicUrl}
          download
          className={btn("primary", "mt-8")}
        >
          Download file
        </a>
      ) : null}
    </div>
  );
}
