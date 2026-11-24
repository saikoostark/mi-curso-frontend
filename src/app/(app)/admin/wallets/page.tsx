'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/api';
import type {
  AdminWalletRowView,
  UserView,
  WalletTransactionView,
} from '@/lib/types';
import { dollarsToCentsString, formatUsdCents } from '@/lib/wallet';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const PAGE_SIZE = 25;

/** Admin roster of funded wallets: search, sort, credit, inspect journal. */
export default function AdminWalletsPage() {
  const [rows, setRows] = useState<AdminWalletRowView[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [credited, setCredited] = useState<CreditTarget | null>(null);
  const [inspected, setInspected] = useState<AdminWalletRowView | null>(null);
  const [reload, setReload] = useState(0);
  const [funding, setFunding] = useState(false);
  const [userQuery, setUserQuery] = useState('');
  const [userResults, setUserResults] = useState<UserView[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await api.admin.listWallets({
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          sort,
          order,
        });
        if (!cancelled) {
          setRows(result.page);
          setTotal(result.pagination.total);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load wallets.',
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, search, sort, order, reload]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Funded wallets</CardTitle>
          <CardDescription>
            Accounts that hold a balance. Only wallet owners appear here.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div>
            <Button variant="outline" size="sm" onClick={() => setFunding(true)}>
              Fund a user
            </Button>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="grid gap-1">
              <Label htmlFor="wallet-search">Search</Label>
              <Input
                id="wallet-search"
                placeholder="email, username or name"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                className="w-64"
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="wallet-sort">Sort</Label>
              <select
                id="wallet-sort"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
                className="h-9 rounded-md border bg-background px-2 text-sm"
              >
                <option value="createdAt">Newest</option>
                <option value="balance">Balance</option>
                <option value="email">Email</option>
              </select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
              }
            >
              {order === 'asc' ? 'Ascending' : 'Descending'}
            </Button>
          </div>

          {rows === null ? (
            <Skeleton className="h-40 w-full" />
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No funded wallets match.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">User</th>
                    <th className="py-2 pr-4 font-medium">Email</th>
                    <th className="py-2 pr-4 text-right font-medium">
                      Balance
                    </th>
                    <th className="py-2 pr-4 font-medium">Funded since</th>
                    <th className="py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.walletId} className="border-b last:border-0">
                      <td className="py-2 pr-4">
                        {row.firstName || row.lastName
                          ? `${row.firstName ?? ''} ${row.lastName ?? ''}`.trim()
                          : row.username}
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {row.email}
                      </td>
                      <td className="py-2 pr-4 text-right font-medium">
                        {formatUsdCents(row.balanceCents)}
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {new Date(row.createdAt).toLocaleDateString()}
                      </td>
                      <td className="flex gap-2 py-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInspected(row)}
                        >
                          Transactions
                        </Button>
                        <Button size="sm" onClick={() => setCredited(row)}>
                          Credit
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages} · {total} wallets
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {funding && (
        <Dialog open onOpenChange={(open) => !open && setFunding(false)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Fund a user</DialogTitle>
              <DialogDescription>
                Search an account by email or username; the wallet is created
                on the first credit.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3">
              <Input
                placeholder="email or username"
                value={userQuery}
                onChange={(event) => setUserQuery(event.target.value)}
              />
              {userQuery.trim().length >= 2 && (
                <UserSearchResults
                  query={userQuery}
                  results={userResults}
                  onPicked={(user) => {
                    setFunding(false);
                    setUserQuery('');
                    setUserResults(null);
                    setCredited({
                      userId: user.id,
                      username: user.username,
                      balanceCents: null,
                    });
                  }}
                  onSearched={setUserResults}
                />
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
      <CreditDialog
        key={`credit-${credited?.userId ?? 'none'}`}
        target={credited}
        onClose={() => setCredited(null)}
        onCredited={() => setReload((r) => r + 1)}
      />
      <JournalDialog
        key={`journal-${inspected?.walletId ?? 'none'}`}
        row={inspected}
        onClose={() => setInspected(null)}
      />
    </div>
  );
}

/** Credit target: an existing wallet row or a freshly searched account. */
interface CreditTarget {
  userId: string;
  username: string;
  /** null for users without a wallet yet. */
  balanceCents: string | null;
}

/** Admin credit dialog: dollars are converted to a cents string client-side. */
function CreditDialog({
  target,
  onClose,
  onCredited,
}: {
  target: CreditTarget | null;
  onClose: () => void;
  onCredited: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!target) return;
    const amountCents = dollarsToCentsString(amount);
    if (!amountCents) {
      toast.error('Enter a positive amount like 100 or 49.99.');
      return;
    }
    if (reason.trim().length < 3) {
      toast.error('Give a short reason (at least 3 characters).');
      return;
    }
    setBusy(true);
    try {
      const result = await api.admin.creditWallet(
        target.userId,
        { amountCents, reason: reason.trim() },
        crypto.randomUUID(),
      );
      toast.success(
        result.replayed
          ? 'Credit replayed (duplicate request).'
          : `Wallet credited; new balance ${formatUsdCents(result.wallet.balanceCents)}.`,
      );
      setAmount('');
      setReason('');
      onCredited();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Credit failed.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Credit {target?.username}</DialogTitle>
          <DialogDescription>
            {target?.balanceCents
              ? `Current balance ${formatUsdCents(target.balanceCents)}`
              : 'This account has no wallet yet; the first credit creates it.'}{' '}
            · the credit is journaled and idempotent.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="credit-amount">Amount (USD)</Label>
            <Input
              id="credit-amount"
              inputMode="decimal"
              placeholder="100.00"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="credit-reason">Reason</Label>
            <Input
              id="credit-reason"
              placeholder="Promotion payout agreed by email"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Crediting…' : 'Credit wallet'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Debounced live user search used by the fund dialog. */
function UserSearchResults({
  query,
  results,
  onSearched,
  onPicked,
}: {
  query: string;
  results: UserView[] | null;
  onSearched: (users: UserView[]) => void;
  onPicked: (user: UserView) => void;
}) {
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const page = await api.admin.listUsers({
          search: query.trim(),
          limit: 5,
        });
        if (!cancelled) onSearched(page.page);
      } catch {
        if (!cancelled) onSearched([]);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  if (results === null) {
    return <p className="text-sm text-muted-foreground">Searching…</p>;
  }
  if (results.length === 0) {
    return <p className="text-sm text-muted-foreground">No accounts match.</p>;
  }
  return (
    <div className="grid gap-1">
      {results.map((user) => (
        <Button
          key={user.id}
          variant="ghost"
          size="sm"
          className="justify-start text-left"
          onClick={() => onPicked(user)}
        >
          {user.username} · {user.email}
        </Button>
      ))}
    </div>
  );
}

/** Read-only journal for one wallet, newest first with load-more. */
function JournalDialog({
  row,
  onClose,
}: {
  row: AdminWalletRowView | null;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<WalletTransactionView[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!row) return;
    let cancelled = false;
    (async () => {
      try {
        const result = await api.admin.listWalletTransactions(row.userId, {
          page: 1,
          limit: 20,
        });
        if (!cancelled) {
          setRows(result.page);
          setTotal(result.pagination.total);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : 'Could not load journal.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [row]);

  async function loadMore() {
    if (!row) return;
    setBusy(true);
    try {
      const result = await api.admin.listWalletTransactions(row.userId, {
        page: page + 1,
        limit: 20,
      });
      setRows((current) => [...current, ...result.page]);
      setTotal(result.pagination.total);
      setPage((p) => p + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Journal · {row?.username}</DialogTitle>
          <DialogDescription>
            {total} event{total === 1 ? '' : 's'} on this wallet.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 max-h-96 overflow-y-auto">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No transactions.</p>
          ) : (
            rows.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-4 border-b pb-2 text-sm last:border-0"
              >
                <div className="grid gap-0.5">
                  <p>{tx.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {tx.kind} · {new Date(tx.createdAt).toLocaleString()}
                  </p>
                </div>
                <span className="font-medium">
                  {tx.amountCents.startsWith('-')
                    ? formatUsdCents(tx.amountCents)
                    : `+${formatUsdCents(tx.amountCents)}`}
                </span>
              </div>
            ))
          )}
          {rows.length < total && (
            <Button
              variant="outline"
              size="sm"
              className="justify-self-start"
              disabled={busy}
              onClick={loadMore}
            >
              Load more
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
