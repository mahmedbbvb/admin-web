"use client";

import Link from "next/link";
import { ArrowRight, DollarSign, Tag, Users } from "lucide-react";
import { PromoStatusBadge } from "@/components/StatusBadge";
import { PLAN_SHORT_AR, TRACK_LABELS_AR } from "@/lib/constants";
import { formatDateAr, formatUsd } from "@/lib/format";
import type {
  CreatorStatsSummary,
  PromoCodeWithMeta,
  SubscriptionRecord,
} from "@/lib/types";

export function CreatorDetailClient({
  summary,
  promoCodes,
  subscriptions,
}: {
  summary: CreatorStatsSummary;
  promoCodes: PromoCodeWithMeta[];
  subscriptions: SubscriptionRecord[];
}) {
  const { creator } = summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/creators"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline mb-2"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>العودة لقائمة منشئي المحتوى</span>
          </Link>
          <h2 className="text-2xl font-extrabold text-white">{creator.name}</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {creator.platform}
            {creator.handle ? ` · ${creator.handle}` : ""}
            {creator.contact ? ` · ${creator.contact}` : ""}
          </p>
        </div>

        <Link
          href={`/promo-codes?creatorId=${creator.id}`}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
        >
          <Tag className="h-4 w-4" />
          <span>إنشاء كود خصم لهذا الصانع</span>
        </Link>
      </div>

      {creator.notes && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-300">
          <strong className="text-slate-200">ملاحظات: </strong>
          {creator.notes}
        </div>
      )}

      {/* Creator KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>إجمالي المشتركين الذين جلبهم</span>
            <Users className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-emerald-400">
            {summary.totalSubscribers}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {summary.monthlySubscribers} شهري · {summary.yearlySubscribers} سنوي
          </div>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-slate-900 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>إجمالي الإيرادات المحققة</span>
            <DollarSign className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-amber-300">
            {formatUsd(summary.totalRevenue)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            صافي المدفوع بعد الخصم
          </div>
        </div>

        <div className="rounded-2xl border border-rose-500/25 bg-slate-900 p-5">
          <div className="text-xs text-slate-400">إجمالي الخصومات الممنوحة</div>
          <div className="mt-2 text-3xl font-extrabold text-rose-300">
            {formatUsd(summary.totalDiscountGiven)}
          </div>
          <div className="mt-1 text-xs text-slate-400">عبر أكواد هذا الصانع</div>
        </div>

        <div className="rounded-2xl border border-sky-500/25 bg-slate-900 p-5">
          <div className="text-xs text-slate-400">أكواد الخصم الخاصة به</div>
          <div className="mt-2 text-3xl font-extrabold text-sky-300">
            {summary.promoCodesCount}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {summary.activePromoCodesCount} كود نشط حالياً
          </div>
        </div>
      </div>

      {/* Promo Codes Table */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <h3 className="text-base font-bold text-white mb-4">
          أكواد الخصم الخاصة بـ {creator.name}
        </h3>
        {promoCodes.length === 0 ? (
          <p className="text-sm text-slate-500">
            لم يتم إنشاء أكواد خصم لهذا الصانع بعد.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-3 font-semibold">الكود</th>
                  <th className="pb-3 font-semibold">قيمة الخصم</th>
                  <th className="pb-3 font-semibold">عدد الاستخدامات</th>
                  <th className="pb-3 font-semibold">الصلاحية</th>
                  <th className="pb-3 font-semibold">الإيرادات</th>
                  <th className="pb-3 font-semibold">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {promoCodes.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 font-mono font-bold text-amber-300">
                      {p.code}
                    </td>
                    <td className="py-3 font-semibold text-white">
                      {formatUsd(p.discountAmount)}
                    </td>
                    <td className="py-3 text-slate-200">
                      {p.usedCount} / {p.isUnlimitedUses ? "∞" : p.maxUses}
                    </td>
                    <td className="py-3 text-xs text-slate-400">
                      {p.isUnlimitedDuration
                        ? "متاح للأبد"
                        : formatDateAr(p.expiresAt)}
                    </td>
                    <td className="py-3 text-emerald-300 font-semibold">
                      {formatUsd(p.totalRevenue)}
                    </td>
                    <td className="py-3">
                      <PromoStatusBadge status={p.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Subscriptions Attributed to Creator */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <h3 className="text-base font-bold text-white mb-4">
          سجل المشتركين القادمين عبر {creator.name} ({subscriptions.length})
        </h3>
        {subscriptions.length === 0 ? (
          <p className="text-sm text-slate-500">
            لا يوجد مشتركون مسجلون عبر أكواد هذا الصانع حتى الآن.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-3 font-semibold">التاريخ</th>
                  <th className="pb-3 font-semibold">الكود</th>
                  <th className="pb-3 font-semibold">الخطة</th>
                  <th className="pb-3 font-semibold">المسار</th>
                  <th className="pb-3 font-semibold">المنصة</th>
                  <th className="pb-3 font-semibold">السعر المدفوع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {subscriptions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 text-xs text-slate-400">
                      {formatDateAr(s.createdAt)}
                    </td>
                    <td className="py-3 font-mono text-xs font-bold text-amber-300">
                      {s.promoCode}
                    </td>
                    <td className="py-3 text-slate-200">
                      {PLAN_SHORT_AR[s.planType]}
                    </td>
                    <td className="py-3 text-slate-300">
                      {TRACK_LABELS_AR[s.track] || s.track}
                    </td>
                    <td className="py-3 text-xs uppercase text-slate-400">
                      {s.platform}
                    </td>
                    <td className="py-3 font-bold text-white">
                      {formatUsd(s.finalPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
