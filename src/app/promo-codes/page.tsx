import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { PromoCodesClient } from "@/components/PromoCodesClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getPromoCodesWithMeta, listCreators } from "@/lib/domain";
import { getStorageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function PromoCodesPage({
  searchParams,
}: {
  searchParams: Promise<{ creatorId?: string }>;
}) {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const [promoCodes, creators, params] = await Promise.all([
    getPromoCodesWithMeta(),
    listCreators(),
    searchParams,
  ]);

  return (
    <AdminShell storageMode={getStorageMode()}>
      <PromoCodesClient
        initialPromoCodes={promoCodes}
        creators={creators}
        preselectedCreatorId={params.creatorId}
      />
    </AdminShell>
  );
}
