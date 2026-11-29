import { EmailApprovePanel } from "./approve-panel";

export default async function EmailApprovePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <EmailApprovePanel token={token ?? null} />;
}
