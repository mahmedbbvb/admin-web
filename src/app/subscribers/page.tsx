import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { SubscribersClient } from "@/components/SubscribersClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { listCreators, listSubscriptions } from "@/lib/domain";
import { getStorageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function SubscribersPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const [subs, creators] = await Promise.all([
    listSubscriptions(),
    listCreators(),
  ]);
  const creatorMap = new Map(creators.map((c) => [c.id, c.name]));
  const rows = subs.map((s) => ({
    ...s,
    creatorName: s.creatorId ? creatorMap.get(s.creatorId) ?? null : null,
  }));

  return (
    <AdminShell storageMode={getStorageMode()}>
      <SubscribersClient initialSubscriptions={rows} creators={creators} />
    </AdminShell>
  );
}
