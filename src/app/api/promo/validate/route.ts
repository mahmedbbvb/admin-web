import { NextResponse } from "next/server";
import { verifyAppApiKey } from "@/lib/auth";
import { validatePromoCodeForApp } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const keyError = verifyAppApiKey(request);
  if (keyError) return keyError;

  try {
    const body = (await request.json()) as {
      code?: string;
      deviceId?: string;
    };

    const result = await validatePromoCodeForApp({
      code: body.code ?? "",
      deviceId: body.deviceId,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("Promo validation error:", err);
    return NextResponse.json(
      {
        valid: false,
        errorCode: "SERVER_ERROR",
        message: "Internal server error",
      },
      { status: 500 },
    );
  }
}
