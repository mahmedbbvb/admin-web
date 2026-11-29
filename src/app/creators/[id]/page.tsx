import { notFound, redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { CreatorDetailClient } from "@/components/CreatorDetailClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getCreatorDetail } from "@/lib/domain";
import { getStorageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function CreatorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const { id } = await params;
  const detail = await getCreatorDetail(id);
  if (!detail) {
    notFound();
  }

  return (
    <AdminShell storageMode={getStorageMode()}>
      <CreatorDetailClient
        summary={detail.summary}
        promoCodes={detail.promoCodes}
        subscriptions={detail.subscriptions}
      />
    </AdminShell>
  );
}
