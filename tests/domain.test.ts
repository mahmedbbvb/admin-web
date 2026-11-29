import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, beforeEach, describe, it } from "node:test";

import {
  computePromoStatus,
  createCreator,
  createPromoCode,
  getCreatorDetail,
  getDashboardStats,
  recordSubscriptionFromApp,
  updatePromoCode,
  validatePromoCodeForApp,
} from "../src/lib/domain.ts";

const tempDir = mkdtempSync(path.join(tmpdir(), "fitlife-admin-test-"));
process.env.FITLIFE_DATA_DIR = tempDir;
delete process.env.BLOB_READ_WRITE_TOKEN;

after(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

beforeEach(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

describe("FitLife Admin JSON Domain Logic", () => {
  it("supports unlimited users + forever promo code with $4.99 discount on monthly and yearly", async () => {
    const creator = await createCreator({
      name: "أحمد فيتنس",
      handle: "@ahmedfit",
      platform: "YouTube",
    });

    const promo = await createPromoCode({
      code: "ahmed5",
      creatorId: creator.id,
      discountAmount: 4.99,
      applicablePlans: ["monthly", "yearly"],
      isUnlimitedUses: true,
      isUnlimitedDuration: true,
      oneUsePerDevice: false,
    });

    assert.equal(promo.code, "AHMED5");
    assert.equal(promo.maxUses, null);
    assert.equal(promo.expiresAt, null);
    assert.equal(computePromoStatus(promo), "active");

    const validation = await validatePromoCodeForApp({
      code: "  ahmed5  ",
      deviceId: "dev_1",
      now: new Date("2035-01-01T00:00:00Z"), // still valid forever
    });

    assert.equal(validation.valid, true);
    assert.equal(validation.creatorName, "أحمد فيتنس");
    assert.equal(validation.discountAmount, 4.99);
    assert.equal(validation.remainingUses, null);
    assert.equal(validation.expiresAt, null);
    assert.equal(validation.pricing?.monthly.originalPrice, 24.99);
    assert.equal(validation.pricing?.monthly.finalPrice, 20.0);
    assert.equal(
      validation.pricing?.monthly.productId,
      "fitlife_pro_monthly_promo_499",
    );
    assert.equal(validation.pricing?.yearly.originalPrice, 99.99);
    assert.equal(validation.pricing?.yearly.finalPrice, 95.0);
    assert.equal(
      validation.pricing?.yearly.productId,
      "fitlife_pro_yearly_promo_499",
    );
  });

  it("enforces maxUses limit, expiration date, paused state, and per-device restriction", async () => {
    const creator = await createCreator({ name: "سارة كوتش" });
    const expiry = new Date("2026-12-10T00:00:00Z");

    const promo = await createPromoCode({
      code: "SARA10",
      creatorId: creator.id,
      discountAmount: 4.99,
      isUnlimitedUses: false,
      maxUses: 2,
      isUnlimitedDuration: false,
      expiresAt: expiry.toISOString(),
      oneUsePerDevice: true,
    });

    // Valid before expiry
    const v1 = await validatePromoCodeForApp({
      code: "SARA10",
      deviceId: "dev_a",
      now: new Date("2026-12-01T00:00:00Z"),
    });
    assert.equal(v1.valid, true);
    assert.equal(v1.remainingUses, 2);

    // Expired after expiry date
    const vExpired = await validatePromoCodeForApp({
      code: "SARA10",
      deviceId: "dev_a",
      now: new Date("2026-12-11T00:00:00Z"),
    });
    assert.equal(vExpired.valid, false);
    assert.equal(vExpired.errorCode, "EXPIRED");

    // Record 1st purchase from dev_a
    const r1 = await recordSubscriptionFromApp({
      transactionId: "tx_001",
      productId: "fitlife_pro_monthly_promo_499",
      planType: "monthly",
      track: "weightLoss",
      courseId: "weight_loss_1",
      deviceId: "dev_a",
      promoCode: "SARA10",
      pricePaid: 20.0,
    });
    assert.equal(r1.recorded, true);
    assert.equal(r1.duplicate, false);

    // Duplicate transactionId must NOT double-count
    const r1Dup = await recordSubscriptionFromApp({
      transactionId: "tx_001",
      productId: "fitlife_pro_monthly_promo_499",
      planType: "monthly",
      track: "weightLoss",
      courseId: "weight_loss_1",
      deviceId: "dev_a",
      promoCode: "SARA10",
      pricePaid: 20.0,
    });
    assert.equal(r1Dup.recorded, false);
    assert.equal(r1Dup.duplicate, true);

    // Same device blocked when oneUsePerDevice = true
    const vSameDev = await validatePromoCodeForApp({
      code: "SARA10",
      deviceId: "dev_a",
      now: new Date("2026-12-02T00:00:00Z"),
    });
    assert.equal(vSameDev.valid, false);
    assert.equal(vSameDev.errorCode, "ALREADY_USED");

    // Second device succeeds (reaches maxUses = 2)
    await recordSubscriptionFromApp({
      transactionId: "tx_002",
      productId: "fitlife_pro_yearly_promo_499",
      planType: "yearly",
      track: "muscleGain",
      courseId: "pro_all",
      deviceId: "dev_b",
      promoCode: "SARA10",
      pricePaid: 95.0,
    });

    // Third device blocked with LIMIT_REACHED
    const vLimit = await validatePromoCodeForApp({
      code: "SARA10",
      deviceId: "dev_c",
      now: new Date("2026-12-03T00:00:00Z"),
    });
    assert.equal(vLimit.valid, false);
    assert.equal(vLimit.errorCode, "LIMIT_REACHED");

    // Paused promo returns INACTIVE
    await updatePromoCode(promo.id, { active: false, isUnlimitedUses: true });
    const vPaused = await validatePromoCodeForApp({
      code: "SARA10",
      deviceId: "dev_c",
      now: new Date("2026-12-03T00:00:00Z"),
    });
    assert.equal(vPaused.valid, false);
    assert.equal(vPaused.errorCode, "INACTIVE");

    // Creator stats & global stats match exactly
    const detail = await getCreatorDetail(creator.id);
    assert.ok(detail);
    assert.equal(detail.summary.totalSubscribers, 2);
    assert.equal(detail.summary.monthlySubscribers, 1);
    assert.equal(detail.summary.yearlySubscribers, 1);
    assert.equal(detail.summary.totalRevenue, 115.0);
    assert.equal(detail.summary.totalDiscountGiven, 9.98);

    // Direct subscriber (no promo)
    await recordSubscriptionFromApp({
      transactionId: "tx_003",
      productId: "fitlife_pro_monthly",
      planType: "monthly",
      track: "healthyLife",
      courseId: "pro_all",
      deviceId: "dev_d",
      pricePaid: 24.99,
    });

    const stats = await getDashboardStats();
    assert.equal(stats.totals.subscribers, 3);
    assert.equal(stats.totals.promoSubscribers, 2);
    assert.equal(stats.totals.directSubscribers, 1);
    assert.equal(stats.byTrack.weightLoss, 1);
    assert.equal(stats.byTrack.muscleGain, 1);
    assert.equal(stats.byTrack.healthyLife, 1);
    assert.equal(stats.totals.grossRevenue, 139.99);
  });
});
