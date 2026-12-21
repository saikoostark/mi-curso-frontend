"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api, idempotencyKey } from "@/lib/api";
import type { PurchaseView } from "@/lib/types";
import { Dialog } from "@/components/dialog";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls, Field, inputCls } from "@/lib/ui";
import { formatUsdCents, publishWalletBalance } from "@/lib/wallet";

/** Self-service refunds are open for this long after the purchase. */
const REFUND_WINDOW_DAYS = 14;
const REFUND_WINDOW_MS = REFUND_WINDOW_DAYS * 24 * 60 * 60 * 1000;

/** Whether this row can still be refunded by the learner. */
function canSelfRefund(row: PurchaseView): boolean {
  return (
    row.status === "completed" &&
    Date.now() - new Date(row.purchasedAt).getTime() <= REFUND_WINDOW_MS
  );
}

export default function PurchasesPage() {
  const [rows, setRows] = useState<PurchaseView[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [nonce, setNonce] = useState(0);
  const [refunding, setRefunding] = useState<PurchaseView | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listMyPurchases({ page, limit: 15 });
        if (!cancelled) {
          setRows(data.page);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load purchases.",
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, nonce]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Purchases
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Every acquisition you made, free or paid, with the amount frozen at
        purchase time. Paid courses can be refunded for {REFUND_WINDOW_DAYS}{" "}
        days after purchase.
      </p>

      {rows === null ? (
        <div className={`${cardCls} mt-8 h-40 animate-pulse opacity-60`} />
      ) : rows.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-12 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            No purchases yet
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Enroll from any course page and it will show up here.
          </p>
          <Link href="/courses" className={btn("primary", "mt-6")}>
            Browse the catalogue
          </Link>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-[var(--line)] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]">
          {rows.map((row) => (
            <li key={row.id} className="px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-bold">
                    <Link
                      href={`/courses/${row.courseId}`}
                      className="truncate hover:text-[var(--accent)]"
                    >
                      {row.courseTitle}
                    </Link>
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {new Date(row.purchasedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={
                      row.status === "refunded"
                        ? "font-[family-name:var(--font-display)] font-bold text-[var(--muted)] line-through"
                        : "font-[family-name:var(--font-display)] font-bold"
                    }
                  >
                    {formatUsdCents(row.amountCents)}
                  </span>
                  <span className={chipCls}>{row.status}</span>
                  {canSelfRefund(row) ? (
                    <button
                      type="button"
                      className={btn("secondary", "px-4 py-1.5 text-xs")}
                      onClick={() => setRefunding(row)}
                    >
                      Refund
                    </button>
                  ) : null}
                </div>
              </div>
              {row.status === "refunded" && row.refundedAt ? (
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Refunded {new Date(row.refundedAt).toLocaleString()}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      <Dialog
        open={refunding !== null}
        title={`Refund — ${refunding?.courseTitle ?? ""}`}
        onClose={() => setRefunding(null)}
      >
        {refunding ? (
          <RefundForm
            purchase={refunding}
            onDone={() => {
              setRefunding(null);
              setNonce((current) => current + 1);
            }}
          />
        ) : null}
      </Dialog>
    </div>
  );
}

function RefundForm({
  purchase,
  onDone,
}: {
  purchase: PurchaseView;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const result = await api.refundMyPurchase(
        purchase.id,
        idempotencyKey(),
        reason.trim() || undefined,
      );
      publishWalletBalance(result.wallet.balanceCents);
      toast.success(
        `${formatUsdCents(result.purchase.amountCents)} returned to your wallet.`,
      );
      onDone();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Refund could not be completed.",
      );
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-[var(--muted)]">
        This reverses the purchase, returns{" "}
        <strong className="text-[var(--text)]">
          {formatUsdCents(purchase.amountCents)}
        </strong>{" "}
        to your wallet and removes your access to the course. Any coupon you
        used becomes available again.
      </p>
      <Field label="Reason (optional)">
        <textarea
          className={`${inputCls} min-h-24 resize-y`}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Tell the creator why you are refunding…"
        />
      </Field>
      <div className="flex justify-end gap-3">
        <button
          type="button"
          className={btn("secondary")}
          onClick={onDone}
          disabled={busy}
        >
          Cancel
        </button>
        <button className={btn("danger")} disabled={busy}>
          {busy ? "Refunding…" : "Refund purchase"}
        </button>
      </div>
    </form>
  );
}
