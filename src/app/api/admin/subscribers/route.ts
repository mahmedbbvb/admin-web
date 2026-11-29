import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { listCreators, listSubscriptions } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const planType = searchParams.get("planType") || "";
  const track = searchParams.get("track") || "";
  const creatorId = searchParams.get("creatorId") || "";
  const promoCode = (searchParams.get("promoCode") || "").trim().toUpperCase();
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const [subs, creators] = await Promise.all([
    listSubscriptions(),
    listCreators(),
  ]);
  const creatorMap = new Map(creators.map((c) => [c.id, c.name]));

  const filtered = subs
    .map((s) => ({
      ...s,
      creatorName: s.creatorId ? creatorMap.get(s.creatorId) ?? null : null,
    }))
    .filter((s) => {
      if (planType && s.planType !== planType) return false;
      if (track && s.track !== track) return false;
      if (creatorId === "direct" && s.creatorId !== null) return false;
      if (creatorId && creatorId !== "direct" && s.creatorId !== creatorId) {
        return false;
      }
      if (promoCode && (s.promoCode || "").toUpperCase() !== promoCode) {
        return false;
      }
      if (q) {
        const hay = [
          s.transactionId,
          s.courseId,
          s.promoCode || "",
          s.creatorName || "",
          s.deviceId,
          s.productId,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  return NextResponse.json({
    total: filtered.length,
    subscriptions: filtered,
  });
}
