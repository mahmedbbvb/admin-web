import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { deletePromoCode, updatePromoCode } from "@/lib/domain";
import type { PlanType } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<{
      code: string;
      creatorId: string | null;
      discountAmount: number;
      applicablePlans: PlanType[];
      storeProductIdMonthly: string;
      storeProductIdYearly: string;
      isUnlimitedUses: boolean;
      maxUses: number | null;
      isUnlimitedDuration: boolean;
      expiresAt: string | null;
      durationDays: number | null;
      oneUsePerDevice: boolean;
      active: boolean;
    }>;

    const updated = await updatePromoCode(id, body);
    if (!updated) {
      return NextResponse.json({ error: "كود الخصم غير موجود" }, { status: 404 });
    }
    return NextResponse.json({ promoCode: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "فشل تحديث كود الخصم";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await context.params;
  const deleted = await deletePromoCode(id);
  if (!deleted) {
    return NextResponse.json({ error: "كود الخصم غير موجود" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
