"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { AuditLogView } from "@/lib/types";
import { AdminNav } from "@/components/admin-nav";
import { Pager } from "@/components/pager";
import { btn, cardCls, chipCls, inputCls } from "@/lib/ui";

const RESOURCES = [
  "users",
  "groups",
  "courses",
  "catalogs",
  "wallet",
  "admin",
  "purchases",
  "media",
  "auth",
];

/** Turns a `yyyy-mm-dd` input value into an ISO timestamp. */
function dayStart(value: string): string | undefined {
  return value ? `${value}T00:00:00.000Z` : undefined;
}

function dayEnd(value: string): string | undefined {
  return value ? `${value}T23:59:59.999Z` : undefined;
}

export default function AdminAuditPage() {
  const [rows, setRows] = useState<AuditLogView[] | null>(null);
  const [action, setAction] = useState("");
  const [debouncedAction, setDebouncedAction] = useState("");
  const [resource, setResource] = useState("");
  const [actorSearch, setActorSearch] = useState("");
  const [debouncedActor, setDebouncedActor] = useState("");
  const [targetId, setTargetId] = useState("");
  const [debouncedTarget, setDebouncedTarget] = useState("");
  const [ip, setIp] = useState("");
  const [debouncedIp, setDebouncedIp] = useState("");
  const [success, setSuccess] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedAction(action.trim());
      setDebouncedActor(actorSearch.trim());
      setDebouncedTarget(targetId.trim());
      setDebouncedIp(ip.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [action, actorSearch, targetId, ip]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.admin.listAuditLogs({
          page,
          limit: 25,
          action: debouncedAction || undefined,
          actorSearch: debouncedActor || undefined,
          targetType: resource || undefined,
          targetId: debouncedTarget || undefined,
          ip: debouncedIp || undefined,
          success: success === "" ? undefined : success === "true",
          from: dayStart(from),
          to: dayEnd(to),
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
  }, [
    page,
    debouncedAction,
    debouncedActor,
    debouncedTarget,
    debouncedIp,
    resource,
    success,
    from,
    to,
  ]);

  function reset() {
    setAction("");
    setResource("");
    setActorSearch("");
    setTargetId("");
    setIp("");
    setSuccess("");
    setFrom("");
    setTo("");
    setPage(1);
  }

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
          placeholder="Action contains…"
          value={action}
          onChange={(event) => setAction(event.target.value)}
        />
        <select
          className={`${inputCls} w-auto`}
          value={resource}
          onChange={(event) => {
            setResource(event.target.value);
            setPage(1);
          }}
        >
          <option value="">Any resource</option>
          {RESOURCES.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Actor email or username…"
          value={actorSearch}
          onChange={(event) => setActorSearch(event.target.value)}
        />
        <input
          className={`${inputCls} max-w-xs`}
          placeholder="Target id contains…"
          value={targetId}
          onChange={(event) => setTargetId(event.target.value)}
        />
        <input
          className={`${inputCls} max-w-[10rem]`}
          placeholder="IP contains…"
          value={ip}
          onChange={(event) => setIp(event.target.value)}
        />
        <select
          className={`${inputCls} w-auto`}
          value={success}
          onChange={(event) => {
            setSuccess(event.target.value);
            setPage(1);
          }}
        >
          <option value="">Any result</option>
          <option value="true">Success</option>
          <option value="false">Failure</option>
        </select>
        <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
          From
          <input
            type="date"
            className={`${inputCls} w-auto`}
            value={from}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
          To
          <input
            type="date"
            className={`${inputCls} w-auto`}
            value={to}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <button className={btn("ghost", "px-3 py-2 text-xs")} onClick={reset}>
          Reset filters
        </button>
      </div>

      {rows === null ? (
        <div className={`${cardCls} mt-8 h-64 animate-pulse opacity-60`} />
      ) : rows.length === 0 ? (
        <div
          className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}
        >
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
                  {row.targetType
                    ? `${row.targetType} ${row.targetId ?? ""}`
                    : ""}
                  {row.actorUserId
                    ? ` · actor ${row.actorUserId.slice(0, 8)}`
                    : " · anonymous"}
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
