"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { MediaAssetView, MediaKind } from "@/lib/types";
import { Pager } from "@/components/pager";
import { UploadDialog } from "@/components/upload-dialog";
import { Dialog } from "@/components/dialog";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";

function StatusChip({ asset }: { asset: MediaAssetView }) {
  const colors: Record<string, string> = {
    ready: "text-[var(--accent)] border-[var(--accent)]/40",
    failed: "text-red-500 border-red-500/40",
    processing: "text-amber-500 border-amber-500/40",
    uploaded: "text-amber-500 border-amber-500/40",
    pending: "text-[var(--muted)] border-[var(--line)]",
  };
  return (
    <span className={`${chipCls} ${colors[asset.status] ?? ""}`}>
      {asset.status}
      {asset.status === "processing" ? ` ${asset.progress}%` : ""}
    </span>
  );
}

export default function MediaPage() {
  const [assets, setAssets] = useState<MediaAssetView[] | null>(null);
  const [kind, setKind] = useState<MediaKind | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleting, setDeleting] = useState<MediaAssetView | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.listMedia({
        page,
        limit: 12,
        kind: kind || undefined,
      });
      setAssets(data.page);
      setTotalPages(data.pagination.totalPages);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not load media.",
      );
      setAssets([]);
    }
  }, [page, kind]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listMedia({
          page,
          limit: 12,
          kind: kind || undefined,
        });
        if (!cancelled) {
          setAssets(data.page);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load media.",
          );
          setAssets([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, kind]);

  // While anything is transcoding, refresh the list to move progress bars.
  useEffect(() => {
    if (!assets?.some((a) => a.status === "processing" || a.status === "uploaded")) {
      return;
    }
    const timer = setInterval(() => {
      void load();
    }, 2500);
    return () => clearInterval(timer);
  }, [assets, load]);

  async function confirmDelete() {
    if (!deleting) {
      return;
    }
    setBusy(true);
    try {
      await api.deleteMedia(deleting.id);
      toast.success("Asset deleted.");
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Media library
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            A reusable library: uploads here can be used by any lesson. You can
            also upload straight from a course cover, your profile or a lesson
            — the file lands here anyway.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            className={`${inputCls} w-auto`}
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as MediaKind | "");
              setPage(1);
            }}
          >
            <option value="">All kinds</option>
            <option value="video">Video</option>
            <option value="image">Image</option>
            <option value="file">File</option>
          </select>
          <button className={btn("primary")} onClick={() => setUploadOpen(true)}>
            Upload
          </button>
        </div>
      </div>

      {assets === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : assets.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-16 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            Nothing uploaded yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Files uploaded from a lesson, a course cover or your profile also
            appear here, ready to be reused.
          </p>
          <button
            className={btn("primary", "mt-6")}
            onClick={() => setUploadOpen(true)}
          >
            Upload your first file
          </button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map((asset) => (
            <li key={asset.id} className={`${cardCls} p-5`}>
              <div className="flex items-center justify-between gap-2">
                <span className={chipCls}>{asset.kind}</span>
                <StatusChip asset={asset} />
              </div>
              <Link
                href={`/media/${asset.id}`}
                className="mt-3 block truncate font-[family-name:var(--font-display)] font-bold hover:text-[var(--accent)]"
              >
                {asset.originalName}
              </Link>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {(asset.sizeBytes / 1024 / 1024).toFixed(1)} MB ·{" "}
                {new Date(asset.createdAt).toLocaleDateString()}
              </p>
              {asset.status === "processing" ? (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--line)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] transition-all"
                    style={{ width: `${asset.progress}%` }}
                  />
                </div>
              ) : null}
              <div className="mt-4 flex gap-2">
                <Link
                  href={`/media/${asset.id}`}
                  className={btn("secondary", "px-4 py-1.5 text-xs")}
                >
                  Open
                </Link>
                <button
                  className={btn("ghost", "px-3 py-1.5 text-xs text-red-500")}
                  onClick={() => setDeleting(asset)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      <UploadDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => void load()}
      />

      <Dialog
        open={deleting !== null}
        title="Delete this asset?"
        onClose={() => setDeleting(null)}
      >
        <p className="text-sm text-[var(--muted)]">
          <span className="font-bold text-[var(--text)]">
            {deleting?.originalName}
          </span>{" "}
          will be removed from storage. Lessons using it lose their video or
          attachment.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button className={btn("secondary")} onClick={() => setDeleting(null)}>
            Cancel
          </button>
          <button
            className={btn("danger")}
            disabled={busy}
            onClick={() => void confirmDelete()}
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </Dialog>
    </div>
  );
}
