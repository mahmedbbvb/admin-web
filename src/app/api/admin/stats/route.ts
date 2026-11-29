import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getDashboardStats } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const stats = await getDashboardStats();
  return NextResponse.json(stats);
}
