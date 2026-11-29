import { RecoverAccountForm } from "./recover-form";

export default async function RecoverAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <RecoverAccountForm token={token ?? null} />;
}
