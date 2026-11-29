import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  listCreators,
  listPromoCodes,
  listSubscriptions,
} from "@/lib/domain";

export const dynamic = "force-dynamic";

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const file = searchParams.get("file") || "all";
  const format = searchParams.get("format") || "json";

  const [creators, promoCodes, subscriptions] = await Promise.all([
    listCreators(),
    listPromoCodes(),
    listSubscriptions(),
  ]);

  if (format === "csv" && file === "subscriptions") {
    const creatorMap = new Map(creators.map((c) => [c.id, c.name]));
    const header = [
      "id",
      "createdAt",
      "transactionId",
      "planType",
      "track",
      "courseId",
      "platform",
      "originalPrice",
      "discountApplied",
      "finalPrice",
      "currency",
      "promoCode",
      "creatorName",
      "deviceId",
    ];
    const rows = subscriptions.map((s) =>
      [
        s.id,
        s.createdAt,
        s.transactionId,
        s.planType,
        s.track,
        s.courseId,
        s.platform,
        s.originalPrice,
        s.discountApplied,
        s.finalPrice,
        s.currency,
        s.promoCode || "",
        s.creatorId ? creatorMap.get(s.creatorId) || "" : "",
        s.deviceId,
      ]
        .map(csvEscape)
        .join(","),
    );
    const csv = `\uFEFF${header.join(",")}\n${rows.join("\n")}`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="fitlife-subscriptions.csv"`,
      },
    });
  }

  let payload: unknown;
  let filename = "fitlife-backup.json";
  if (file === "creators") {
    payload = creators;
    filename = "creators.json";
  } else if (file === "promo-codes") {
    payload = promoCodes;
    filename = "promo-codes.json";
  } else if (file === "subscriptions") {
    payload = subscriptions;
    filename = "subscriptions.json";
  } else {
    payload = {
      exportedAt: new Date().toISOString(),
      creators,
      promoCodes,
      subscriptions,
    };
  }

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
