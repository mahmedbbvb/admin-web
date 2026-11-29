export type PlanType = "monthly" | "yearly";

export type TrackType = "weightLoss" | "muscleGain" | "healthyLife";

export type PlatformType = "android" | "ios" | "other";

export type PromoComputedStatus = "active" | "paused" | "expired" | "exhausted";

export interface Creator {
  id: string;
  name: string;
  handle: string;
  platform: string;
  contact?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  creatorId: string | null;
  discountAmount: number;
  applicablePlans: PlanType[];
  storeProductIdMonthly: string;
  storeProductIdYearly: string;
  isUnlimitedUses: boolean;
  maxUses: number | null;
  usedCount: number;
  isUnlimitedDuration: boolean;
  expiresAt: string | null;
  oneUsePerDevice: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionRecord {
  id: string;
  transactionId: string;
  deviceId: string;
  productId: string;
  planType: PlanType;
  platform: PlatformType;
  track: TrackType;
  courseId: string;
  currency: string;
  originalPrice: number;
  discountApplied: number;
  finalPrice: number;
  promoCodeId: string | null;
  promoCode: string | null;
  creatorId: string | null;
  verificationSource: string;
  createdAt: string;
}

export interface PromoPlanPricing {
  originalPrice: number;
  discountAmount: number;
  finalPrice: number;
  productId: string;
}

export interface PromoValidationResponse {
  valid: boolean;
  code?: string;
  promoCodeId?: string;
  creatorId?: string | null;
  creatorName?: string | null;
  discountAmount?: number;
  applicablePlans?: PlanType[];
  pricing?: {
    monthly: PromoPlanPricing;
    yearly: PromoPlanPricing;
  };
  remainingUses?: number | null;
  expiresAt?: string | null;
  errorCode?: string;
  message?: string;
}

export interface CreatorStatsSummary {
  creator: Creator;
  promoCodesCount: number;
  activePromoCodesCount: number;
  totalSubscribers: number;
  monthlySubscribers: number;
  yearlySubscribers: number;
  totalRevenue: number;
  totalDiscountGiven: number;
}

export interface PromoCodeWithMeta extends PromoCode {
  creatorName: string | null;
  status: PromoComputedStatus;
  remainingUses: number | null;
  totalRevenue: number;
}

export type StorageMode = "vercel-blob" | "local-json" | "vercel-unconfigured";

export interface DashboardStats {
  storageMode: StorageMode;
  pricing: {
    monthly: number;
    yearly: number;
    defaultDiscount: number;
    currency: string;
  };
  totals: {
    subscribers: number;
    monthlySubscribers: number;
    yearlySubscribers: number;
    promoSubscribers: number;
    directSubscribers: number;
    grossRevenue: number;
    totalDiscounts: number;
    creatorsCount: number;
    promoCodesCount: number;
    activePromoCodesCount: number;
  };
  byTrack: Record<TrackType, number>;
  byCourse: Array<{ courseId: string; count: number }>;
  topCreators: CreatorStatsSummary[];
  recentSubscriptions: Array<
    SubscriptionRecord & { creatorName: string | null }
  >;
}
