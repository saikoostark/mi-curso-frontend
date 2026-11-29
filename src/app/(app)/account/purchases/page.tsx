"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { PurchaseView } from "@/lib/types";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls } from "@/lib/ui";
import { formatUsdCents } from "@/lib/wallet";

export default function PurchasesPage() {
  const [rows, setRows] = useState<PurchaseView[] | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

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
  }, [page]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Purchases
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Every acquisition you made, free or paid, with the amount frozen at
        purchase time.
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
    </div>
  );
}
