import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { CreatorsClient } from "@/components/CreatorsClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getCreatorsWithStats } from "@/lib/domain";
import { getStorageMode } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function CreatorsPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const creators = await getCreatorsWithStats();

  return (
    <AdminShell storageMode={getStorageMode()}>
      <CreatorsClient initialCreators={creators} />
    </AdminShell>
  );
}
