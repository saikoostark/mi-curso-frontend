"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api, idempotencyKey } from "@/lib/api";
import type { PurchaseView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Dialog } from "@/components/dialog";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls, inputCls, Field } from "@/lib/ui";
import { formatUsdCents } from "@/lib/wallet";

export default function AdminPurchasesPage() {
  const [rows, setRows] = useState<PurchaseView[] | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("");
  const [order, setOrder] = useState("");
  const [page, setPage] = useState(1);
  const [nonce, setNonce] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [refunding, setRefunding] = useState<PurchaseView | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listPurchases({
          page,
          limit: 15,
          search: debounced || undefined,
          status: status || undefined,
          sort: sort || undefined,
          order: order || undefined,
        });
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
  }, [page, nonce, debounced, status, sort, order]);

  return (
    <div>
      <AdminNav />
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          Purchases
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Payment history across the platform. Refunding returns the money to
          the buyer wallet and revokes the enrollment.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Search course/buyer…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={`${inputCls} w-auto`}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="completed">Completed</option>
          <option value="refunded">Refunded</option>
        </select>
        <select
          className={`${inputCls} w-auto`}
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Newest first</option>
          <option value="amount">Amount</option>
        </select>
        {sort ? (
          <select
            className={`${inputCls} w-auto`}
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          >
            <option value="">desc</option>
            <option value="asc">asc</option>
          </select>
        ) : null}
      </div>

      {rows === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : rows.length === 0 ? (
        <div
          className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}
        >
          No purchases match.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-3 p-5`}
            >
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  <Link
                    href={`/courses/${row.courseId}`}
                    className="hover:text-[var(--accent)]"
                  >
                    {row.courseTitle}
                  </Link>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {row.buyerUsername ?? row.buyerId}{" "}
                  {row.buyerEmail ? `· ${row.buyerEmail}` : ""} ·{" "}
                  {new Date(row.purchasedAt).toLocaleString()}
                </p>
                {row.status === "refunded" && row.refundedAt ? (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    refunded {new Date(row.refundedAt).toLocaleString()}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-4">
                <span className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--accent)]">
                  {formatUsdCents(row.amountCents)}
                </span>
                <span className={chipCls}>{row.status}</span>
                {row.status === "completed" ? (
                  <button
                    className={btn("secondary", "px-4 py-1.5 text-xs")}
                    onClick={() => setRefunding(row)}
                  >
                    Refund
                  </button>
                ) : null}
              </div>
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
  // One key for this dialog: pressing Refund twice replays the first command.
  const [key] = useState(idempotencyKey);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const outcome = await api.admin.refundPurchase(
        purchase.id,
        key,
        reason.trim() || undefined,
      );
      toast.success(
        outcome.replayed
          ? "Identical refund already applied (replayed)."
          : `Refunded ${formatUsdCents(purchase.amountCents)} to the buyer.`,
      );
      onDone();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Refund failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-[var(--muted)]">
        {formatUsdCents(purchase.amountCents)} returns to{" "}
        <span className="font-bold text-[var(--text)]">
          {purchase.buyerUsername ?? purchase.buyerId}
        </span>
        ; the enrollment is revoked.
      </p>
      <Field label="Reason (optional)">
        <input
          className={inputCls}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Broken lesson, duplicate charge…"
        />
      </Field>
      <div className="flex gap-3">
        <button
          type="button"
          className={btn("secondary")}
          onClick={onDone}
        >
          Cancel
        </button>
        <button className={btn("primary", "flex-1")} disabled={busy}>
          {busy ? "Refunding…" : "Refund purchase"}
        </button>
      </div>
    </form>
  );
}
