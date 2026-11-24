'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import type { WalletTransactionView, WalletView } from '@/lib/types';
import { formatUsdCents } from '@/lib/wallet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

const PAGE_SIZE = 20;

const KIND_LABEL: Record<WalletTransactionView['kind'], string> = {
  wallet_credit: 'Credit',
  course_purchase: 'Purchase',
  course_refund: 'Refund',
};

/** Wallet: balance plus the journal of every event that touched it. */
export default function WalletPage() {
  const [wallet, setWallet] = useState<WalletView | null>(null);
  const [rows, setRows] = useState<WalletTransactionView[] | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [walletResult, txResult] = await Promise.all([
          api.getWallet(),
          api.listWalletTransactions({ page: 1, limit: PAGE_SIZE }),
        ]);
        if (!cancelled) {
          setWallet(walletResult);
          setRows(txResult.page);
          setTotal(txResult.pagination.total);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load wallet.',
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    const next = page + 1;
    try {
      const result = await api.listWalletTransactions({
        page: next,
        limit: PAGE_SIZE,
      });
      setRows((current) => [...(current ?? []), ...result.page]);
      setTotal(result.pagination.total);
      setPage(next);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Could not load more.',
      );
    } finally {
      setLoadingMore(false);
    }
  }

  if (!wallet || rows === null) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Balance
          </CardTitle>
          <CardDescription>
            {wallet.currency} · funds are added by the platform team
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold tracking-tight">
            {formatUsdCents(wallet.balanceCents)}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transactions</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No transactions yet.
            </p>
          ) : (
            rows.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-4 border-b pb-2 last:border-0"
              >
                <div className="grid gap-0.5 text-sm">
                  <p className="font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(tx.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{KIND_LABEL[tx.kind]}</Badge>
                  <span
                    className={
                      tx.amountCents.startsWith('-')
                        ? 'text-sm font-medium text-destructive'
                        : 'text-sm font-medium text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    {tx.amountCents.startsWith('-')
                      ? formatUsdCents(tx.amountCents)
                      : `+${formatUsdCents(tx.amountCents)}`}
                  </span>
                </div>
              </div>
            ))
          )}
          {rows.length < total && (
            <Button
              variant="outline"
              size="sm"
              className="justify-self-start"
              disabled={loadingMore}
              onClick={loadMore}
            >
              {loadingMore ? 'Loading…' : 'Load more'}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
