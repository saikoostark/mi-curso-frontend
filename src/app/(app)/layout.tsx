import { AppHeader } from "@/components/app-header";
import { RequireAuth } from "@/components/require-auth";

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <AppHeader />
      <RequireAuth>
        <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
      </RequireAuth>
    </>
  );
}
