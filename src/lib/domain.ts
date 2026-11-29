import { randomBytes } from "crypto";
import {
  basePriceForPlan,
  DEFAULT_STORE_PRODUCTS,
  defaultPromoProductForPlan,
  UNIFIED_PRICING,
} from "./constants.ts";
import {
  getStorageMode,
  readJsonCollection,
  writeJsonCollection,
} from "./storage.ts";
import type {
  Creator,
  CreatorStatsSummary,
  DashboardStats,
  PlanType,
  PlatformType,
  PromoCode,
  PromoCodeWithMeta,
  PromoComputedStatus,
  PromoValidationResponse,
  SubscriptionRecord,
  TrackType,
} from "./types.ts";

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${randomBytes(4).toString("hex")}`;
}

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

// ── Collection Loaders / Savers ──────────────────────────────────────────────

export async function listCreators(): Promise<Creator[]> {
  return readJsonCollection<Creator[]>("creators.json", []);
}

export async function saveCreators(creators: Creator[]): Promise<void> {
  await writeJsonCollection("creators.json", creators);
}

export async function listPromoCodes(): Promise<PromoCode[]> {
  return readJsonCollection<PromoCode[]>("promo-codes.json", []);
}

export async function savePromoCodes(codes: PromoCode[]): Promise<void> {
  await writeJsonCollection("promo-codes.json", codes);
}

export async function listSubscriptions(): Promise<SubscriptionRecord[]> {
  return readJsonCollection<SubscriptionRecord[]>("subscriptions.json", []);
}

export async function saveSubscriptions(
  subs: SubscriptionRecord[],
): Promise<void> {
  await writeJsonCollection("subscriptions.json", subs);
}

// ── Promo Status & Validation ────────────────────────────────────────────────

export function computePromoStatus(
  promo: PromoCode,
  now: Date = new Date(),
): PromoComputedStatus {
  if (!promo.active) return "paused";
  if (!promo.isUnlimitedDuration && promo.expiresAt) {
    const exp = new Date(promo.expiresAt);
    if (!Number.isNaN(exp.getTime()) && now.getTime() > exp.getTime()) {
      return "expired";
    }
  }
  if (
    !promo.isUnlimitedUses &&
    promo.maxUses !== null &&
    promo.usedCount >= promo.maxUses
  ) {
    return "exhausted";
  }
  return "active";
}

export async function validatePromoCodeForApp(params: {
  code: string;
  deviceId?: string;
  now?: Date;
}): Promise<PromoValidationResponse> {
  const normalized = normalizePromoCode(params.code || "");
  if (!normalized) {
    return {
      valid: false,
      errorCode: "EMPTY_CODE",
      message: "Promo code is required",
    };
  }

  const now = params.now ?? new Date();
  const [codes, creators, subs] = await Promise.all([
    listPromoCodes(),
    listCreators(),
    listSubscriptions(),
  ]);

  const promo = codes.find((c) => normalizePromoCode(c.code) === normalized);
  if (!promo) {
    return {
      valid: false,
      errorCode: "NOT_FOUND",
      message: "Promo code does not exist",
    };
  }

  if (!promo.active) {
    return {
      valid: false,
      errorCode: "INACTIVE",
      message: "Promo code is currently disabled",
    };
  }

  if (!promo.isUnlimitedDuration && promo.expiresAt) {
    const exp = new Date(promo.expiresAt);
    if (!Number.isNaN(exp.getTime()) && now.getTime() > exp.getTime()) {
      return {
        valid: false,
        errorCode: "EXPIRED",
        message: "Promo code has expired",
      };
    }
  }

  if (
    !promo.isUnlimitedUses &&
    promo.maxUses !== null &&
    promo.usedCount >= promo.maxUses
  ) {
    return {
      valid: false,
      errorCode: "LIMIT_REACHED",
      message: "Promo code has reached its maximum usage limit",
    };
  }

  if (promo.oneUsePerDevice && params.deviceId) {
    const alreadyUsed = subs.some(
      (s) =>
        s.deviceId === params.deviceId &&
        (s.promoCodeId === promo.id ||
          (s.promoCode && normalizePromoCode(s.promoCode) === normalized)),
    );
    if (alreadyUsed) {
      return {
        valid: false,
        errorCode: "ALREADY_USED",
        message: "This device has already redeemed this promo code",
      };
    }
  }

  const creator = promo.creatorId
    ? creators.find((cr) => cr.id === promo.creatorId) ?? null
    : null;

  const monthlyEligible = promo.applicablePlans.includes("monthly");
  const yearlyEligible = promo.applicablePlans.includes("yearly");

  const monthlyDiscount = monthlyEligible
    ? Math.min(promo.discountAmount, UNIFIED_PRICING.monthly)
    : 0;
  const yearlyDiscount = yearlyEligible
    ? Math.min(promo.discountAmount, UNIFIED_PRICING.yearly)
    : 0;

  const remainingUses =
    promo.isUnlimitedUses || promo.maxUses === null
      ? null
      : Math.max(0, promo.maxUses - promo.usedCount);

  return {
    valid: true,
    code: promo.code,
    promoCodeId: promo.id,
    creatorId: promo.creatorId,
    creatorName: creator?.name ?? null,
    discountAmount: roundMoney(promo.discountAmount),
    applicablePlans: promo.applicablePlans,
    pricing: {
      monthly: {
        originalPrice: UNIFIED_PRICING.monthly,
        discountAmount: roundMoney(monthlyDiscount),
        finalPrice: roundMoney(UNIFIED_PRICING.monthly - monthlyDiscount),
        productId: monthlyEligible
          ? promo.storeProductIdMonthly ||
            defaultPromoProductForPlan("monthly", promo.discountAmount)
          : DEFAULT_STORE_PRODUCTS.monthlyBase,
      },
      yearly: {
        originalPrice: UNIFIED_PRICING.yearly,
        discountAmount: roundMoney(yearlyDiscount),
        finalPrice: roundMoney(UNIFIED_PRICING.yearly - yearlyDiscount),
        productId: yearlyEligible
          ? promo.storeProductIdYearly ||
            defaultPromoProductForPlan("yearly", promo.discountAmount)
          : DEFAULT_STORE_PRODUCTS.yearlyBase,
      },
    },
    remainingUses,
    expiresAt: promo.isUnlimitedDuration ? null : promo.expiresAt,
  };
}

// ── Subscription Recording (Deduplicated) ────────────────────────────────────

export async function recordSubscriptionFromApp(input: {
  transactionId: string;
  productId: string;
  planType: string;
  platform?: string;
  track?: string;
  courseId?: string;
  deviceId?: string;
  promoCode?: string | null;
  pricePaid?: number;
  currency?: string;
  verificationSource?: string;
  now?: Date;
}): Promise<{
  ok: true;
  recorded: boolean;
  duplicate: boolean;
  subscriptionId: string;
}> {
  const txId = (input.transactionId || "").trim();
  if (!txId) {
    throw new Error("transactionId is required");
  }

  const [subs, codes] = await Promise.all([
    listSubscriptions(),
    listPromoCodes(),
  ]);

  const existing = subs.find((s) => s.transactionId === txId);
  if (existing) {
    return {
      ok: true,
      recorded: false,
      duplicate: true,
      subscriptionId: existing.id,
    };
  }

  const planType: PlanType = input.planType === "yearly" ? "yearly" : "monthly";
  const track: TrackType =
    input.track === "muscleGain" || input.track === "healthyLife"
      ? input.track
      : "weightLoss";
  const platform: PlatformType =
    input.platform === "ios" || input.platform === "android"
      ? input.platform
      : "other";

  const originalPrice = basePriceForPlan(planType);
  let promoCodeId: string | null = null;
  let resolvedPromoCode: string | null = null;
  let creatorId: string | null = null;
  let discountApplied = 0;

  if (input.promoCode && input.promoCode.trim()) {
    const normalized = normalizePromoCode(input.promoCode);
    const promoIndex = codes.findIndex(
      (c) => normalizePromoCode(c.code) === normalized,
    );
    if (promoIndex >= 0) {
      const promo = codes[promoIndex];
      promoCodeId = promo.id;
      resolvedPromoCode = promo.code;
      creatorId = promo.creatorId;
      discountApplied = promo.applicablePlans.includes(planType)
        ? roundMoney(Math.min(promo.discountAmount, originalPrice))
        : 0;

      // Increment usage count on confirmed purchase
      codes[promoIndex] = {
        ...promo,
        usedCount: promo.usedCount + 1,
        updatedAt: (input.now ?? new Date()).toISOString(),
      };
      await savePromoCodes(codes);
    }
  }

  const computedFinal = roundMoney(
    Math.max(0, originalPrice - discountApplied),
  );
  const finalPrice =
    typeof input.pricePaid === "number" &&
    Number.isFinite(input.pricePaid) &&
    input.pricePaid >= 0
      ? roundMoney(input.pricePaid)
      : computedFinal;

  const record: SubscriptionRecord = {
    id: makeId("sub"),
    transactionId: txId,
    deviceId: (input.deviceId || "unknown").trim(),
    productId: (input.productId || "").trim(),
    planType,
    platform,
    track,
    courseId: (input.courseId || "weight_loss_1").trim(),
    currency: (input.currency || UNIFIED_PRICING.currency).toUpperCase(),
    originalPrice,
    discountApplied,
    finalPrice,
    promoCodeId,
    promoCode: resolvedPromoCode,
    creatorId,
    verificationSource: (input.verificationSource || "google_play").trim(),
    createdAt: (input.now ?? new Date()).toISOString(),
  };

  subs.unshift(record);
  await saveSubscriptions(subs);

  return {
    ok: true,
    recorded: true,
    duplicate: false,
    subscriptionId: record.id,
  };
}

// ── Creators CRUD ────────────────────────────────────────────────────────────

export async function createCreator(input: {
  name: string;
  handle?: string;
  platform?: string;
  contact?: string;
  notes?: string;
  active?: boolean;
}): Promise<Creator> {
  const name = (input.name || "").trim();
  if (!name) throw new Error("اسم صانع المحتوى مطلوب");

  const creators = await listCreators();
  const nowIso = new Date().toISOString();
  const creator: Creator = {
    id: makeId("cr"),
    name,
    handle: (input.handle || "").trim(),
    platform: (input.platform || "YouTube").trim(),
    contact: (input.contact || "").trim() || undefined,
    notes: (input.notes || "").trim() || undefined,
    active: input.active ?? true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  creators.unshift(creator);
  await saveCreators(creators);
  return creator;
}

export async function updateCreator(
  id: string,
  patch: Partial<{
    name: string;
    handle: string;
    platform: string;
    contact: string;
    notes: string;
    active: boolean;
  }>,
): Promise<Creator | null> {
  const creators = await listCreators();
  const idx = creators.findIndex((c) => c.id === id);
  if (idx < 0) return null;

  const current = creators[idx];
  const updated: Creator = {
    ...current,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    handle: patch.handle !== undefined ? patch.handle.trim() : current.handle,
    platform:
      patch.platform !== undefined ? patch.platform.trim() : current.platform,
    contact:
      patch.contact !== undefined
        ? patch.contact.trim() || undefined
        : current.contact,
    notes:
      patch.notes !== undefined
        ? patch.notes.trim() || undefined
        : current.notes,
    active: patch.active !== undefined ? patch.active : current.active,
    updatedAt: new Date().toISOString(),
  };

  if (!updated.name) throw new Error("اسم صانع المحتوى مطلوب");
  creators[idx] = updated;
  await saveCreators(creators);
  return updated;
}

export async function deleteCreator(id: string): Promise<boolean> {
  const creators = await listCreators();
  const next = creators.filter((c) => c.id !== id);
  if (next.length === creators.length) return false;
  await saveCreators(next);

  // Detach creatorId from any promo codes referencing this creator
  const codes = await listPromoCodes();
  let changed = false;
  for (let i = 0; i < codes.length; i++) {
    if (codes[i].creatorId === id) {
      codes[i] = { ...codes[i], creatorId: null };
      changed = true;
    }
  }
  if (changed) await savePromoCodes(codes);

  return true;
}

// ── Promo Codes CRUD ─────────────────────────────────────────────────────────

export async function createPromoCode(input: {
  code: string;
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
}): Promise<PromoCode> {
  const normalized = normalizePromoCode(input.code || "");
  if (!normalized || normalized.length < 2) {
    throw new Error("كود الخصم يجب أن يتكون من حرفين على الأقل");
  }
  if (!/^[A-Z0-9_-]+$/.test(normalized)) {
    throw new Error("كود الخصم يجب أن يحتوي على أحرف إنجليزية وأرقام فقط");
  }

  const codes = await listPromoCodes();
  if (codes.some((c) => normalizePromoCode(c.code) === normalized)) {
    throw new Error("كود الخصم مستخدم بالفعل");
  }

  const discountAmount = roundMoney(
    typeof input.discountAmount === "number" &&
      Number.isFinite(input.discountAmount) &&
      input.discountAmount > 0
      ? input.discountAmount
      : UNIFIED_PRICING.defaultCreatorDiscount,
  );

  const applicablePlans: PlanType[] =
    Array.isArray(input.applicablePlans) && input.applicablePlans.length > 0
      ? input.applicablePlans.filter(
          (p): p is PlanType => p === "monthly" || p === "yearly",
        )
      : ["monthly", "yearly"];

  const isUnlimitedUses = Boolean(input.isUnlimitedUses);
  const maxUses = isUnlimitedUses
    ? null
    : Math.max(1, Math.floor(Number(input.maxUses) || 1));

  const isUnlimitedDuration = Boolean(input.isUnlimitedDuration);
  let expiresAt: string | null = null;
  if (!isUnlimitedDuration) {
    if (input.expiresAt) {
      const parsed = new Date(input.expiresAt);
      if (Number.isNaN(parsed.getTime())) {
        throw new Error("تاريخ الانتهاء غير صالح");
      }
      expiresAt = parsed.toISOString();
    } else if (input.durationDays && input.durationDays > 0) {
      const d = new Date(
        Date.now() + Number(input.durationDays) * 24 * 60 * 60 * 1000,
      );
      expiresAt = d.toISOString();
    } else {
      throw new Error("حدد مدة الصلاحية أو اختر متاح للأبد");
    }
  }

  const nowIso = new Date().toISOString();
  const promo: PromoCode = {
    id: makeId("promo"),
    code: normalized,
    creatorId: input.creatorId ? input.creatorId.trim() : null,
    discountAmount,
    applicablePlans,
    storeProductIdMonthly:
      (input.storeProductIdMonthly || "").trim() ||
      defaultPromoProductForPlan("monthly", discountAmount),
    storeProductIdYearly:
      (input.storeProductIdYearly || "").trim() ||
      defaultPromoProductForPlan("yearly", discountAmount),
    isUnlimitedUses,
    maxUses,
    usedCount: 0,
    isUnlimitedDuration,
    expiresAt,
    oneUsePerDevice: Boolean(input.oneUsePerDevice),
    active: input.active ?? true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  codes.unshift(promo);
  await savePromoCodes(codes);
  return promo;
}

export async function updatePromoCode(
  id: string,
  patch: Partial<{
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
  }>,
): Promise<PromoCode | null> {
  const codes = await listPromoCodes();
  const idx = codes.findIndex((c) => c.id === id);
  if (idx < 0) return null;

  const current = codes[idx];
  let nextCode = current.code;
  if (patch.code !== undefined) {
    nextCode = normalizePromoCode(patch.code);
    if (!nextCode || !/^[A-Z0-9_-]+$/.test(nextCode)) {
      throw new Error("كود الخصم غير صالح");
    }
    if (
      codes.some(
        (c, i) => i !== idx && normalizePromoCode(c.code) === nextCode,
      )
    ) {
      throw new Error("كود الخصم مستخدم بالفعل");
    }
  }

  const nextDiscount =
    patch.discountAmount !== undefined
      ? roundMoney(Math.max(0.01, Number(patch.discountAmount)))
      : current.discountAmount;

  const nextUnlimitedUses =
    patch.isUnlimitedUses !== undefined
      ? patch.isUnlimitedUses
      : current.isUnlimitedUses;

  const nextMaxUses = nextUnlimitedUses
    ? null
    : patch.maxUses !== undefined
      ? Math.max(1, Math.floor(Number(patch.maxUses) || 1))
      : current.maxUses ?? 100;

  const nextUnlimitedDuration =
    patch.isUnlimitedDuration !== undefined
      ? patch.isUnlimitedDuration
      : current.isUnlimitedDuration;

  let nextExpiresAt = current.expiresAt;
  if (nextUnlimitedDuration) {
    nextExpiresAt = null;
  } else if (patch.expiresAt !== undefined) {
    if (patch.expiresAt) {
      const parsed = new Date(patch.expiresAt);
      if (Number.isNaN(parsed.getTime())) {
        throw new Error("تاريخ الانتهاء غير صالح");
      }
      nextExpiresAt = parsed.toISOString();
    } else {
      nextExpiresAt = null;
    }
  } else if (patch.durationDays && patch.durationDays > 0) {
    nextExpiresAt = new Date(
      Date.now() + Number(patch.durationDays) * 24 * 60 * 60 * 1000,
    ).toISOString();
  }

  const nextPlans =
    patch.applicablePlans !== undefined && patch.applicablePlans.length > 0
      ? patch.applicablePlans.filter(
          (p): p is PlanType => p === "monthly" || p === "yearly",
        )
      : current.applicablePlans;

  const updated: PromoCode = {
    ...current,
    code: nextCode,
    creatorId:
      patch.creatorId !== undefined ? patch.creatorId : current.creatorId,
    discountAmount: nextDiscount,
    applicablePlans: nextPlans,
    storeProductIdMonthly:
      patch.storeProductIdMonthly !== undefined
        ? patch.storeProductIdMonthly.trim() ||
          defaultPromoProductForPlan("monthly", nextDiscount)
        : current.storeProductIdMonthly,
    storeProductIdYearly:
      patch.storeProductIdYearly !== undefined
        ? patch.storeProductIdYearly.trim() ||
          defaultPromoProductForPlan("yearly", nextDiscount)
        : current.storeProductIdYearly,
    isUnlimitedUses: nextUnlimitedUses,
    maxUses: nextMaxUses,
    isUnlimitedDuration: nextUnlimitedDuration,
    expiresAt: nextExpiresAt,
    oneUsePerDevice:
      patch.oneUsePerDevice !== undefined
        ? patch.oneUsePerDevice
        : current.oneUsePerDevice,
    active: patch.active !== undefined ? patch.active : current.active,
    updatedAt: new Date().toISOString(),
  };

  codes[idx] = updated;
  await savePromoCodes(codes);
  return updated;
}

export async function deletePromoCode(id: string): Promise<boolean> {
  const codes = await listPromoCodes();
  const next = codes.filter((c) => c.id !== id);
  if (next.length === codes.length) return false;
  await savePromoCodes(next);
  return true;
}

// ── Analytics & Aggregations ─────────────────────────────────────────────────

export async function getPromoCodesWithMeta(): Promise<PromoCodeWithMeta[]> {
  const [codes, creators, subs] = await Promise.all([
    listPromoCodes(),
    listCreators(),
    listSubscriptions(),
  ]);
  const creatorMap = new Map(creators.map((c) => [c.id, c.name]));
  const now = new Date();

  return codes.map((code) => {
    const codeSubs = subs.filter(
      (s) => s.promoCodeId === code.id || s.promoCode === code.code,
    );
    const totalRevenue = roundMoney(
      codeSubs.reduce((acc, s) => acc + s.finalPrice, 0),
    );
    const remainingUses =
      code.isUnlimitedUses || code.maxUses === null
        ? null
        : Math.max(0, code.maxUses - code.usedCount);

    return {
      ...code,
      creatorName: code.creatorId ? creatorMap.get(code.creatorId) ?? null : null,
      status: computePromoStatus(code, now),
      remainingUses,
      totalRevenue,
    };
  });
}

export async function getCreatorsWithStats(): Promise<CreatorStatsSummary[]> {
  const [creators, codes, subs] = await Promise.all([
    listCreators(),
    listPromoCodes(),
    listSubscriptions(),
  ]);
  const now = new Date();

  return creators
    .map((creator) => {
      const creatorCodes = codes.filter((c) => c.creatorId === creator.id);
      const creatorSubs = subs.filter((s) => s.creatorId === creator.id);
      const monthlySubscribers = creatorSubs.filter(
        (s) => s.planType === "monthly",
      ).length;
      const yearlySubscribers = creatorSubs.filter(
        (s) => s.planType === "yearly",
      ).length;
      const totalRevenue = roundMoney(
        creatorSubs.reduce((acc, s) => acc + s.finalPrice, 0),
      );
      const totalDiscountGiven = roundMoney(
        creatorSubs.reduce((acc, s) => acc + s.discountApplied, 0),
      );
      const activePromoCodesCount = creatorCodes.filter(
        (c) => computePromoStatus(c, now) === "active",
      ).length;

      return {
        creator,
        promoCodesCount: creatorCodes.length,
        activePromoCodesCount,
        totalSubscribers: creatorSubs.length,
        monthlySubscribers,
        yearlySubscribers,
        totalRevenue,
        totalDiscountGiven,
      };
    })
    .sort((a, b) => b.totalSubscribers - a.totalSubscribers);
}

export async function getCreatorDetail(id: string): Promise<{
  summary: CreatorStatsSummary;
  promoCodes: PromoCodeWithMeta[];
  subscriptions: SubscriptionRecord[];
} | null> {
  const [creatorsStats, allCodes, allSubs] = await Promise.all([
    getCreatorsWithStats(),
    getPromoCodesWithMeta(),
    listSubscriptions(),
  ]);

  const summary = creatorsStats.find((c) => c.creator.id === id);
  if (!summary) return null;

  return {
    summary,
    promoCodes: allCodes.filter((c) => c.creatorId === id),
    subscriptions: allSubs.filter((s) => s.creatorId === id),
  };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [creatorsStats, codes, subs] = await Promise.all([
    getCreatorsWithStats(),
    listPromoCodes(),
    listSubscriptions(),
  ]);
  const now = new Date();
  const creatorMap = new Map(
    creatorsStats.map((c) => [c.creator.id, c.creator.name]),
  );

  const byTrack: Record<TrackType, number> = {
    weightLoss: 0,
    muscleGain: 0,
    healthyLife: 0,
  };
  const courseCounter = new Map<string, number>();

  let monthlySubscribers = 0;
  let yearlySubscribers = 0;
  let promoSubscribers = 0;
  let grossRevenue = 0;
  let totalDiscounts = 0;

  for (const s of subs) {
    if (s.planType === "yearly") yearlySubscribers++;
    else monthlySubscribers++;

    if (s.promoCode) promoSubscribers++;
    grossRevenue += s.finalPrice;
    totalDiscounts += s.discountApplied;

    if (s.track in byTrack) {
      byTrack[s.track]++;
    }
    courseCounter.set(s.courseId, (courseCounter.get(s.courseId) ?? 0) + 1);
  }

  const byCourse = Array.from(courseCounter.entries())
    .map(([courseId, count]) => ({ courseId, count }))
    .sort((a, b) => b.count - a.count);

  const activePromoCodesCount = codes.filter(
    (c) => computePromoStatus(c, now) === "active",
  ).length;

  return {
    storageMode: getStorageMode(),
    pricing: {
      monthly: UNIFIED_PRICING.monthly,
      yearly: UNIFIED_PRICING.yearly,
      defaultDiscount: UNIFIED_PRICING.defaultCreatorDiscount,
      currency: UNIFIED_PRICING.currency,
    },
    totals: {
      subscribers: subs.length,
      monthlySubscribers,
      yearlySubscribers,
      promoSubscribers,
      directSubscribers: subs.length - promoSubscribers,
      grossRevenue: roundMoney(grossRevenue),
      totalDiscounts: roundMoney(totalDiscounts),
      creatorsCount: creatorsStats.length,
      promoCodesCount: codes.length,
      activePromoCodesCount,
    },
    byTrack,
    byCourse,
    topCreators: creatorsStats.slice(0, 10),
    recentSubscriptions: subs.slice(0, 15).map((s) => ({
      ...s,
      creatorName: s.creatorId ? creatorMap.get(s.creatorId) ?? null : null,
    })),
  };
}
