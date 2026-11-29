"use client";

import type { PromoComputedStatus } from "@/lib/types";

const STATUS_MAP: Record<
  PromoComputedStatus,
  { label: string; className: string }
> = {
  active: {
    label: "نشط",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  paused: {
    label: "متوقف مؤقتاً",
    className: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
  expired: {
    label: "منتهي المدة",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  exhausted: {
    label: "اكتمل العدد",
    className: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
};

export function PromoStatusBadge({ status }: { status: PromoComputedStatus }) {
  const info = STATUS_MAP[status] ?? STATUS_MAP.paused;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.className}`}
    >
      {info.label}
    </span>
  );
}
