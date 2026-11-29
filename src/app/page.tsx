import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { DashboardClient } from "@/components/DashboardClient";
import { isAdminAuthenticated } from "@/lib/auth";
import { getDashboardStats } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/login");
  }

  const stats = await getDashboardStats();

  return (
    <AdminShell storageMode={stats.storageMode}>
      <DashboardClient stats={stats} />
    </AdminShell>
  );
}
