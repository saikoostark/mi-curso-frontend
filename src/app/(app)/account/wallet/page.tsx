"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { WalletTransactionView, WalletView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { cardCls, chipCls } from "@/lib/ui";
import { formatUsdCents } from "@/lib/wallet";

const KIND_LABEL: Record<string, string> = {
  wallet_credit: "Credit",
  course_purchase: "Purchase",
  course_refund: "Refund",
  course_sale: "Course sale",
  course_creator_clawback: "Refund clawback",
};

export default function WalletPage() {
  const [wallet, setWallet] = useState<WalletView | null>(null);
  const [rows, setRows] = useState<WalletTransactionView[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [walletData, txData] = await Promise.all([
          api.getWallet(),
          api.listWalletTransactions({ page, limit: 15 }),
        ]);
        if (!cancelled) {
          setWallet(walletData);
          setRows(txData.page);
          setTotalPages(txData.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load wallet.",
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Wallet
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        One balance, every course. Money is kept in exact cents — never
        rounded, never lost.
      </p>

      <div className={`${cardCls} mt-8 p-8 text-center`}>
        <p className="text-xs font-bold tracking-[0.25em] text-[var(--muted)] uppercase">
          Available balance
        </p>
        <p className="mt-2 font-[family-name:var(--font-display)] text-5xl font-extrabold text-[var(--accent)]">
          {wallet ? formatUsdCents(wallet.balanceCents) : "…"}
        </p>
        <p className="mt-2 text-xs text-[var(--muted)]">
          {wallet?.currency ?? "USD"} · funded by admin credits; purchases
          debit it directly
        </p>
      </div>

      {rows === null ? (
        <div className={`${cardCls} mt-6 h-40 animate-pulse opacity-60`} />
      ) : rows.length === 0 ? (
        <div className={`${cardCls} mt-6 px-8 py-12 text-center`}>
          <p className="font-[family-name:var(--font-display)] text-lg font-bold">
            Journal is empty
          </p>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Credits and purchases will show up here as they happen.
          </p>
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-[var(--line)] overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <span className={chipCls}>
                    {KIND_LABEL[row.kind] ?? row.kind}
                  </span>
                  <span className="truncate">{row.description}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {new Date(row.createdAt).toLocaleString()}
                </p>
              </div>
              <span
                className={
                  row.amountCents.startsWith("-")
                    ? "font-[family-name:var(--font-display)] font-bold text-red-500"
                    : "font-[family-name:var(--font-display)] font-bold text-[var(--accent)]"
                }
              >
                {formatUsdCents(row.amountCents)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      <p className="mt-6 text-sm text-[var(--muted)]">
        Want to buy a course?{" "}
        <Link href="/courses" className="font-bold text-[var(--accent)]">
          Browse the catalogue
        </Link>{" "}
        — checkout debits this balance. See{" "}
        <Link
          href="/account/purchases"
          className="font-bold text-[var(--accent)]"
        >
          purchase history
        </Link>{" "}
        for what you paid.
      </p>
    </div>
  );
}
