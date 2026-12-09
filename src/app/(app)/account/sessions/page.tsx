"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import type { SessionView } from "@/lib/types";
import { useSession } from "@/lib/auth/session";
import { Dialog } from "@/components/dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { btn, cardCls, chipCls } from "@/lib/ui";

export default function SessionsPage() {
  const { logout } = useSession();
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionView[] | null>(null);
  const [confirm, setConfirm] = useState<"all" | "others" | null>(null);
  const [revoking, setRevoking] = useState<SessionView | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const data = await api.listSessions();
      setSessions(data.sessions);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not load sessions.",
      );
      setSessions([]);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.listSessions();
        if (!cancelled) {
          setSessions(data.sessions);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Could not load sessions.",
          );
          setSessions([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function revoke(id: string) {
    try {
      await api.revokeSession(id);
      toast.success("Session revoked.");
      setRevoking(null);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Revoke failed.");
    }
  }

  async function runFleet(kind: "all" | "others") {
    setBusy(true);
    try {
      if (kind === "all") {
        await api.logoutAll();
        await logout();
        router.replace("/login");
        return;
      }
      const data = await api.logoutOthers();
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed.");
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Active sessions
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Every device holding a refresh token for your account.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className={btn("secondary")}
            onClick={() => setConfirm("others")}
          >
            Log out others
          </button>
          <button className={btn("danger")} onClick={() => setConfirm("all")}>
            Log out everywhere
          </button>
        </div>
      </div>

      {sessions === null ? (
        <div className={`${cardCls} mt-8 h-40 animate-pulse opacity-60`} />
      ) : sessions.length === 0 ? (
        <div className={`${cardCls} mt-8 px-8 py-12 text-center text-sm text-[var(--muted)]`}>
          No session data.
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {sessions.map((session) => (
            <li
              key={session.id}
              className={`${cardCls} flex flex-wrap items-center justify-between gap-3 p-5`}
            >
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-bold">
                  {session.current ? (
                    <span className={chipCls}>THIS DEVICE</span>
                  ) : null}
                  <span className="truncate">
                    {session.userAgent ?? "Unknown client"}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {session.ip ?? "no ip"} · created{" "}
                  {new Date(session.createdAt).toLocaleDateString()} · last
                  used {new Date(session.lastUsedAt).toLocaleString()}
                </p>
              </div>
              {!session.current ? (
                <button
                  className={btn("secondary")}
                  onClick={() => setRevoking(session)}
                >
                  Revoke
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={confirm !== null}
        title={
          confirm === "all"
            ? "Log out everywhere?"
            : "Log out all other devices?"
        }
        onClose={() => setConfirm(null)}
      >
        <p className="text-sm text-[var(--muted)]">
          {confirm === "all"
            ? "This ends every session including yours — you will be signed out here."
            : "Every session except this one will be ended."}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            className={btn("secondary")}
            onClick={() => setConfirm(null)}
          >
            Cancel
          </button>
          <button
            className={btn("danger")}
            disabled={busy}
            onClick={() => confirm && void runFleet(confirm)}
          >
            {busy ? "Working…" : "Confirm"}
          </button>
        </div>
      </Dialog>

      <ConfirmDialog
        open={revoking !== null}
        title="Revoke this session?"
        description={
          revoking ? (
            <>
              <strong>{revoking.userAgent ?? "This device"}</strong> will be
              signed out immediately. It can sign in again with your password.
            </>
          ) : null
        }
        confirmLabel="Revoke"
        onConfirm={() => {
          if (revoking) {
            void revoke(revoking.id);
          }
        }}
        onClose={() => setRevoking(null)}
      />
    </div>
  );
}
