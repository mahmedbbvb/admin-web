"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, FileJson, FileSpreadsheet, Search } from "lucide-react";
import { PLAN_SHORT_AR, TRACK_LABELS_AR } from "@/lib/constants";
import { formatDateAr, formatUsd } from "@/lib/format";
import type { Creator, SubscriptionRecord } from "@/lib/types";

type SubRow = SubscriptionRecord & { creatorName: string | null };

export function SubscribersClient({
  initialSubscriptions,
  creators,
}: {
  initialSubscriptions: SubRow[];
  creators: Creator[];
}) {
  const [planFilter, setPlanFilter] = useState("");
  const [trackFilter, setTrackFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("");
  const [query, setQuery] = useState("");

  const filtered = initialSubscriptions.filter((s) => {
    if (planFilter && s.planType !== planFilter) return false;
    if (trackFilter && s.track !== trackFilter) return false;
    if (creatorFilter === "direct" && s.creatorId !== null) return false;
    if (
      creatorFilter &&
      creatorFilter !== "direct" &&
      s.creatorId !== creatorFilter
    ) {
      return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const hay = [
        s.transactionId,
        s.courseId,
        s.promoCode || "",
        s.creatorName || "",
        s.productId,
        s.deviceId,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filteredRevenue = filtered.reduce((acc, s) => acc + s.finalPrice, 0);
  const filteredDiscounts = filtered.reduce(
    (acc, s) => acc + s.discountApplied,
    0,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            سجل المشتركين والنسخ الاحتياطي (JSON)
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            استعراض وتصفية كل اشتراكات الكورسات وتحميل ملفات JSON أو CSV في أي
            وقت
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/export?file=all&format=json"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            <FileJson className="h-4 w-4" />
            <span>تحميل الكل (JSON)</span>
          </a>
          <a
            href="/api/admin/export?file=subscriptions&format=csv"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
            <span>تصدير Excel (CSV)</span>
          </a>
        </div>
      </div>

      {/* Individual JSON Files Download Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-xs">
        <span className="font-semibold text-slate-300 ml-2">
          تحميل ملفات JSON الفردية:
        </span>
        {[
          { key: "creators", label: "creators.json" },
          { key: "promo-codes", label: "promo-codes.json" },
          { key: "subscriptions", label: "subscriptions.json" },
        ].map((f) => (
          <a
            key={f.key}
            href={`/api/admin/export?file=${f.key}&format=json`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 font-mono text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{f.label}</span>
          </a>
        ))}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث بالكود أو رقم العملية..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pr-10 pl-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="">كل الخطط</option>
          <option value="monthly">شهري ($24.99)</option>
          <option value="yearly">سنوي ($99.99)</option>
        </select>

        <select
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="">كل المسارات</option>
          <option value="weightLoss">إنقاص الوزن</option>
          <option value="muscleGain">بناء العضلات</option>
          <option value="healthyLife">حياة صحية</option>
        </select>

        <select
          value={creatorFilter}
          onChange={(e) => setCreatorFilter(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="">كل المصادر</option>
          <option value="direct">اشتراك مباشر (بدون كود)</option>
          {creators.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Filtered Summary Strip */}
      <div className="flex flex-wrap gap-4 text-xs text-slate-300">
        <span>
          النتائج: <strong className="text-white">{filtered.length}</strong>{" "}
          اشتراك
        </span>
        <span>
          إجمالي المدفوع:{" "}
          <strong className="text-emerald-400">
            {formatUsd(filteredRevenue)}
          </strong>
        </span>
        <span>
          إجمالي الخصومات:{" "}
          <strong className="text-rose-300">
            {formatUsd(filteredDiscounts)}
          </strong>
        </span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center text-sm text-slate-400">
          لا توجد اشتراكات مطابقة لمعايير التصفية الحالية.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-slate-950/60">
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="px-4 py-3.5 font-semibold">التاريخ</th>
                  <th className="px-4 py-3.5 font-semibold">الخطة</th>
                  <th className="px-4 py-3.5 font-semibold">المسار / الكورس</th>
                  <th className="px-4 py-3.5 font-semibold">كود الخصم</th>
                  <th className="px-4 py-3.5 font-semibold">صانع المحتوى</th>
                  <th className="px-4 py-3.5 font-semibold">الخصم</th>
                  <th className="px-4 py-3.5 font-semibold">المدفوع</th>
                  <th className="px-4 py-3.5 font-semibold">رقم العملية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {formatDateAr(s.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          s.planType === "yearly"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-sky-500/15 text-sky-300"
                        }`}
                      >
                        {PLAN_SHORT_AR[s.planType]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-200 text-xs font-medium">
                        {TRACK_LABELS_AR[s.track] || s.track}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {s.courseId}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {s.promoCode ? (
                        <span className="font-mono text-xs font-bold rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
                          {s.promoCode}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">مباشر</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {s.creatorId && s.creatorName ? (
                        <Link
                          href={`/creators/${s.creatorId}`}
                          className="text-xs font-semibold text-emerald-400 hover:underline"
                        >
                          {s.creatorName}
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-rose-300 text-xs">
                      {s.discountApplied > 0
                        ? `-${formatUsd(s.discountApplied)}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 font-bold text-white">
                      {formatUsd(s.finalPrice)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                      {s.transactionId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
