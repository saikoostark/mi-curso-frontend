"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { EmailChangePreview } from "@/lib/types";
import { btn, cardCls } from "@/lib/ui";

export function EmailApprovePanel({ token }: { token: string | null }) {
  const [preview, setPreview] = useState<EmailChangePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await api.previewEmailApprove(token);
        if (!cancelled) {
          setPreview(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError ? err.message : "Link is invalid.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function approve() {
    if (!token) {
      return;
    }
    setBusy(true);
    try {
      const data = await api.approveEmail(token);
      toast.success(data.message);
      setDone(true);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Approval failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${cardCls} p-8 text-center`}>
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight">
        Confirm email change
      </h1>
      {!token ? (
        <p className="mt-4 text-sm text-[var(--muted)]">
          This page expects a confirmation token from your email.
        </p>
      ) : error ? (
        <p className="mt-4 text-sm font-semibold text-red-500">{error}</p>
      ) : done ? (
        <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
          Email updated. Sign in with your new address from now on.
        </p>
      ) : preview ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            Your address will change to{" "}
            <span className="font-bold text-[var(--text)]">
              {preview.newEmail}
            </span>
            .
          </p>
          <button className={btn("primary", "w-full")} disabled={busy} onClick={approve}>
            {busy ? "Confirming…" : "Confirm new email"}
          </button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-[var(--muted)]">Loading…</p>
      )}
      <p className="mt-6 text-sm text-[var(--muted)]">
        <Link href="/login" className="font-bold text-[var(--accent)]">
          Go to sign in
        </Link>
      </p>
    </div>
  );
}
