import { AppHeader } from "@/components/app-header";

export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </>
  );
}
