import type { PlanType, TrackType } from "./types.ts";

export const UNIFIED_PRICING = {
  currency: "USD",
  monthly: 24.99,
  yearly: 99.99,
  defaultCreatorDiscount: 4.99,
} as const;

export const DEFAULT_STORE_PRODUCTS = {
  monthlyBase: "fitlife_pro_monthly",
  yearlyBase: "fitlife_pro_yearly",
  monthlyPromo499: "fitlife_pro_monthly_promo_499",
  yearlyPromo499: "fitlife_pro_yearly_promo_499",
} as const;

export const TRACK_LABELS_AR: Record<TrackType, string> = {
  weightLoss: "إنقاص الوزن",
  muscleGain: "بناء العضلات",
  healthyLife: "حياة صحية",
};

export const PLAN_LABELS_AR: Record<PlanType, string> = {
  monthly: "شهري ($24.99)",
  yearly: "سنوي ($99.99)",
};

export const PLAN_SHORT_AR: Record<PlanType, string> = {
  monthly: "شهري",
  yearly: "سنوي",
};

export const CREATOR_PLATFORMS = [
  "YouTube",
  "TikTok",
  "Instagram",
  "Snapchat",
  "Facebook",
  "X / Twitter",
  "أخرى",
] as const;

export function basePriceForPlan(planType: PlanType): number {
  return planType === "yearly" ? UNIFIED_PRICING.yearly : UNIFIED_PRICING.monthly;
}

export function defaultPromoProductForPlan(
  planType: PlanType,
  discountAmount: number,
): string {
  const rounded = Math.round(discountAmount * 100);
  if (rounded === 499) {
    return planType === "yearly"
      ? DEFAULT_STORE_PRODUCTS.yearlyPromo499
      : DEFAULT_STORE_PRODUCTS.monthlyPromo499;
  }
  return planType === "yearly"
    ? `fitlife_pro_yearly_promo_${rounded}`
    : `fitlife_pro_monthly_promo_${rounded}`;
}
