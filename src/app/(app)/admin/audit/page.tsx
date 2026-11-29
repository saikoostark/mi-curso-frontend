"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AuditLogView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Pager } from "@/components/pager";
import { cardCls, chipCls, inputCls } from "@/lib/ui";

export default function AdminAuditPage() {
  const [rows, setRows] = useState<AuditLogView[] | null>(null);
  const [action, setAction] = useState("");
  const [debouncedAction, setDebouncedAction] = useState("");
  const [success, setSuccess] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedAction(action.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [action]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listAuditLogs({
          page,
          limit: 25,
          action: debouncedAction || undefined,
          success: success === "" ? undefined : success === "true",
        });
        if (!cancelled) {
          setRows(data.page);
          setTotalPages(data.pagination.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Could not load audit.",
          );
          setRows([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, debouncedAction, success]);

  return (
    <div>
      <AdminNav />
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
        Audit log
      </h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        Append-only record of every privileged action.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Filter by action…"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        />
        <select
          className={`${inputCls} w-auto`}
          value={success}
          onChange={(e) => {
            setSuccess(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Any result</option>
          <option value="true">Success</option>
          <option value="false">Failure</option>
        </select>
      </div>

      {rows === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : rows.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}>
          Nothing logged for this filter.
        </div>
      ) : (
        <ul className="mt-8 space-y-2">
          {rows.map((row) => (
            <li
              key={row.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm`}
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-bold">
                  {row.action}
                  <span
                    className={`${chipCls} ${
                      row.success
                        ? "text-[var(--accent)] border-[var(--accent)]/40"
                        : "text-red-500 border-red-500/40"
                    }`}
                  >
                    {row.statusCode}
                  </span>
                </p>
                <p className="mt-1 truncate text-xs text-[var(--muted)]">
                  {row.targetType ? `${row.targetType} ${row.targetId ?? ""}` : ""}
                  {row.actorUserId ? ` · actor ${row.actorUserId.slice(0, 8)}` : " · anonymous"}
                  {row.ip ? ` · ${row.ip}` : ""}
                </p>
              </div>
              <span className="text-xs text-[var(--muted)]">
                {new Date(row.createdAt).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
