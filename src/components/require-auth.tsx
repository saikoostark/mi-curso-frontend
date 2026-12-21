"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "@/lib/auth/session";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status !== "unauthenticated") return;
    // Remember where the visitor was so login can bring them back.
    const current = `${window.location.pathname}${window.location.search}`;
    const next = current.startsWith("/login") ? null : current;
    router.replace(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="grid min-h-[60svh] place-items-center">
        <span className="size-8 animate-spin rounded-full border-2 border-[var(--line)] border-t-[var(--accent)]" />
      </div>
    );
  }
  if (status === "unauthenticated") {
    return null;
  }
  return <>{children}</>;
}
