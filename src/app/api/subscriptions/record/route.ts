import { NextResponse } from "next/server";
import { verifyAppApiKey } from "@/lib/auth";
import { recordSubscriptionFromApp } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const keyError = verifyAppApiKey(request);
  if (keyError) return keyError;

  try {
    const body = (await request.json()) as {
      transactionId?: string;
      productId?: string;
      planType?: string;
      platform?: string;
      track?: string;
      courseId?: string;
      deviceId?: string;
      promoCode?: string | null;
      pricePaid?: number;
      currency?: string;
      verificationSource?: string;
    };

    if (!body.transactionId || !body.productId) {
      return NextResponse.json(
        { ok: false, error: "transactionId and productId are required" },
        { status: 400 },
      );
    }

    const result = await recordSubscriptionFromApp({
      transactionId: body.transactionId,
      productId: body.productId,
      planType: body.planType || "monthly",
      platform: body.platform,
      track: body.track,
      courseId: body.courseId,
      deviceId: body.deviceId,
      promoCode: body.promoCode,
      pricePaid: body.pricePaid,
      currency: body.currency,
      verificationSource: body.verificationSource,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("Record subscription error:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to record subscription" },
      { status: 500 },
    );
  }
}
