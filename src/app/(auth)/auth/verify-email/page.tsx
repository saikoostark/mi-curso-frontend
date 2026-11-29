"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, request } from "@/lib/api";
import { btn, cardCls } from "@/lib/ui";

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<"working" | "done" | "error">("working");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params = await searchParams;
      if (cancelled || !params.token) {
        return;
      }
      setToken(params.token);
      try {
        const data = await request<{ message: string }>(
          `/auth/verify-email?token=${encodeURIComponent(params.token)}`,
        );
        if (!cancelled) {
          setMessage(data.message);
          setState("done");
        }
      } catch (err) {
        if (!cancelled) {
          setMessage(
            err instanceof ApiError ? err.message : "Verification failed.",
          );
          setState("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  return (
    <div className={`${cardCls} p-8 text-center`}>
      {state === "working" ? (
        <p className="text-sm text-[var(--muted)]">Verifying your email…</p>
      ) : (
        <>
          <p
            className={
              state === "done"
                ? "font-[family-name:var(--font-display)] text-xl font-bold text-[var(--accent)]"
                : "font-[family-name:var(--font-display)] text-xl font-bold text-red-500"
            }
          >
            {state === "done" ? "Email verified" : "Could not verify"}
          </p>
          <p className="mt-3 text-sm text-[var(--muted)]">{message}</p>
          <Link href="/login" className={btn("primary", "mt-6")}>
            Go to sign in
          </Link>
        </>
      )}
      {token ? null : (
        <p className="mt-4 text-xs text-[var(--muted)]">
          Open the link from the verification email to activate your account.
        </p>
      )}
    </div>
  );
}
