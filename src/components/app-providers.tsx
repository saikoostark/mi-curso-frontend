"use client";

import { Toaster } from "sonner";
import { SessionProvider } from "@/lib/auth/session";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "var(--bg)",
            color: "var(--text)",
            border: "1px solid var(--line)",
          },
        }}
      />
    </SessionProvider>
  );
}
