import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createPromoCode, getPromoCodesWithMeta } from "@/lib/domain";
import type { PlanType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const promoCodes = await getPromoCodesWithMeta();
  return NextResponse.json({ promoCodes });
}

export async function POST(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = (await request.json()) as {
      code?: string;
      creatorId?: string | null;
      discountAmount?: number;
      applicablePlans?: PlanType[];
      storeProductIdMonthly?: string;
      storeProductIdYearly?: string;
      isUnlimitedUses?: boolean;
      maxUses?: number | null;
      isUnlimitedDuration?: boolean;
      expiresAt?: string | null;
      durationDays?: number | null;
      oneUsePerDevice?: boolean;
      active?: boolean;
    };

    const promoCode = await createPromoCode({
      code: body.code ?? "",
      creatorId: body.creatorId,
      discountAmount: body.discountAmount,
      applicablePlans: body.applicablePlans,
      storeProductIdMonthly: body.storeProductIdMonthly,
      storeProductIdYearly: body.storeProductIdYearly,
      isUnlimitedUses: body.isUnlimitedUses,
      maxUses: body.maxUses,
      isUnlimitedDuration: body.isUnlimitedDuration,
      expiresAt: body.expiresAt,
      durationDays: body.durationDays,
      oneUsePerDevice: body.oneUsePerDevice,
      active: body.active,
    });
    return NextResponse.json({ promoCode }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "فشل إنشاء كود الخصم";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
