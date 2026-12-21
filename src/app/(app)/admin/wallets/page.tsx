"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api, idempotencyKey } from "@/lib/api";
import type {
  AdminWalletRowView,
  UserView,
  WalletTransactionView,
} from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Dialog } from "@/components/dialog";
import { Pager } from "@/components/pager";
import { btn, cardCls, inputCls } from "@/lib/ui";
import { Field } from "@/lib/ui";
import { reportApiError, type FieldErrors } from "@/lib/form-errors";
import { dollarsToCentsString, formatUsdCents } from "@/lib/wallet";

export default function AdminWalletsPage() {
  const [rows, setRows] = useState<AdminWalletRowView[] | null>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [sort, setSort] = useState("");
  const [order, setOrder] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [fundOpen, setFundOpen] = useState(false);
  const [journal, setJournal] = useState<AdminWalletRowView | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const data = await api.admin.listWallets({
        page,
        limit: 15,
        search: debounced || undefined,
        sort: sort || undefined,
        order: order || undefined,
      });
      setRows(data.page);
      setTotalPages(data.pagination.totalPages);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not load wallets.",
      );
      setRows([]);
    }
  }, [page, debounced, sort, order]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listWallets({
          page,
          limit: 15,
          search: debounced || undefined,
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
            err instanceof ApiError ? err.message : "Could not load wallets.",
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, debounced, sort, order]);

  return (
    <div>
      <AdminNav />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Wallets
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Funded balances only — use Fund a user to provision a new wallet.
          </p>
        </div>
        <button className={btn("primary")} onClick={() => setFundOpen(true)}>
          Fund a user
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Search email/username…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={`${inputCls} w-auto`}
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Newest first</option>
          <option value="balance">Balance</option>
          <option value="username">Username</option>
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
        <div className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}>
          No funded wallets match.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {rows.map((row) => (
            <li
              key={row.walletId}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-3 p-5`}
            >
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  <Link
                    href={`/admin/users/${row.userId}`}
                    className="hover:text-[var(--accent)]"
                  >
                    {row.username}
                  </Link>{" "}
                  <span className="font-normal text-[var(--muted)]">
                    {row.email}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  funded {new Date(row.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--accent)]">
                  {formatUsdCents(row.balanceCents)}
                </span>
                <button
                  className={btn("secondary", "px-4 py-1.5 text-xs")}
                  onClick={() => setJournal(row)}
                >
                  Journal
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />

      <FundDialog
        open={fundOpen}
        onClose={() => setFundOpen(false)}
        onCredited={() => void load()}
      />

      <Dialog
        open={journal !== null}
        title={`Journal — ${journal?.username ?? ""}`}
        onClose={() => setJournal(null)}
      >
        {journal ? <JournalBody userId={journal.userId} /> : null}
      </Dialog>
    </div>
  );
}

function JournalBody({ userId }: { userId: string }) {
  const [rows, setRows] = useState<WalletTransactionView[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listWalletTransactions(userId, {
          limit: 50,
        });
        if (!cancelled) {
          setRows(data.page);
        }
      } catch {
        if (!cancelled) {
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (rows === null) {
    return <p className="text-sm text-[var(--muted)]">Loading…</p>;
  }
  if (rows.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">No journal entries.</p>
    );
  }
  return (
    <ul className="max-h-96 space-y-2 overflow-auto">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-2.5 text-sm"
        >
          <div className="min-w-0">
            <p className="font-bold">{row.kind}</p>
            <p className="truncate text-xs text-[var(--muted)]">
              {row.description}
            </p>
          </div>
          <span
            className={
              row.amountCents.startsWith("-")
                ? "font-bold text-red-500"
                : "font-bold text-[var(--accent)]"
            }
          >
            {formatUsdCents(row.amountCents)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function FundDialog({
  open,
  onClose,
  onCredited,
}: {
  open: boolean;
  onClose: () => void;
  onCredited: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserView[]>([]);
  const [target, setTarget] = useState<UserView | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("Manual credit");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  /** Clears the dialog before it closes so the next funding starts fresh. */
  function close() {
    setQuery("");
    setResults([]);
    setTarget(null);
    setAmount("");
    setErrors({});
    onClose();
  }

  useEffect(() => {
    if (!open) {
      return;
    }
    const trimmed = query.trim();
    if (!trimmed || target) {
      return;
    }
    const timer = setTimeout(() => {
      void api.admin
        .listUsers({ search: trimmed, limit: 8 })
        .then((data) => setResults(data.page))
        .catch(() => setResults([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [open, query, target]);

  async function credit(event: React.FormEvent) {
    event.preventDefault();
    if (!target) {
      return;
    }
    const amountCents = dollarsToCentsString(amount);
    if (!amountCents) {
      setErrors({
        amount: "Amount must be a positive dollar value like 25 or 10.50.",
      });
      return;
    }
    setBusy(true);
    try {
      const outcome = await api.admin.creditWallet(
        target.id,
        { amountCents, reason },
        idempotencyKey(),
      );
      toast.success(
        outcome.replayed
          ? "Identical credit already applied (replayed)."
          : `Credited ${formatUsdCents(amountCents)} to ${target.username}.`,
      );
      onCredited();
      close();
    } catch (err) {
      setErrors(
        reportApiError(err, "Credit failed.", { amountCents: "amount" }),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} title="Fund a user" onClose={close}>
      {target ? (
        <form onSubmit={credit} noValidate className="space-y-4">
          <p className="text-sm">
            Crediting{" "}
            <span className="font-bold">
              {target.username} ({target.email})
            </span>
          </p>
          <Field label="Amount (USD)" error={errors.amount}>
            <input
              className={inputCls}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setErrors((prev) => ({ ...prev, amount: "" }));
              }}
              placeholder="25.00"
              aria-invalid={errors.amount ? true : undefined}
              required
            />
          </Field>
          <Field label="Reason (journal description)" error={errors.reason}>
            <input
              className={inputCls}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setErrors((prev) => ({ ...prev, reason: "" }));
              }}
              aria-invalid={errors.reason ? true : undefined}
              required
            />
          </Field>
          <div className="flex gap-3">
            <button
              type="button"
              className={btn("secondary")}
              onClick={() => setTarget(null)}
            >
              Change user
            </button>
            <button className={btn("primary", "flex-1")} disabled={busy}>
              {busy ? "Crediting…" : "Credit wallet"}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <Field label="Search user">
            <input
              className={inputCls}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="email or username…"
              autoFocus
            />
          </Field>
          {results.length === 0 && query.trim() ? (
            <p className="text-sm text-[var(--muted)]">Searching…</p>
          ) : null}
          <ul className="max-h-64 space-y-2 overflow-auto">
            {results.map((user) => (
              <li key={user.id}>
                <button
                  type="button"
                  className="w-full rounded-xl border border-[var(--line)] px-4 py-3 text-left text-sm hover:border-[var(--accent)]"
                  onClick={() => setTarget(user)}
                >
                  <span className="font-bold">{user.username}</span>{" "}
                  <span className="text-[var(--muted)]">{user.email}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Dialog>
  );
}
