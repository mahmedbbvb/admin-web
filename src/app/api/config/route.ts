import { NextResponse } from "next/server";
import { DEFAULT_STORE_PRODUCTS, UNIFIED_PRICING } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    pricing: UNIFIED_PRICING,
    products: DEFAULT_STORE_PRODUCTS,
    unifiedTracks: true,
    dietAndWorkoutCombined: true,
  });
}
