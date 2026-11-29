"use client";

import Link from "next/link";
import {
  ArrowUpLeft,
  Calendar,
  CreditCard,
  DollarSign,
  Download,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import { PLAN_SHORT_AR, TRACK_LABELS_AR } from "@/lib/constants";
import { formatDateAr, formatUsd } from "@/lib/format";
import type { DashboardStats, TrackType } from "@/lib/types";

export function DashboardClient({ stats }: { stats: DashboardStats }) {
  const { totals, byTrack, byCourse, topCreators, recentSubscriptions } = stats;
  const maxTrackCount = Math.max(1, ...Object.values(byTrack));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            لوحة الإحصائيات العامة
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            متابعة المشتركين في الكورسات، أداء منشئي المحتوى، وأكواد الخصم
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/promo-codes"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
          >
            <Tag className="h-4 w-4" />
            <span>إدارة أكواد الخصم</span>
          </Link>
          <a
            href="/api/admin/export?file=all&format=json"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            <span>تحميل نسخة JSON</span>
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="إجمالي المشتركين"
          value={String(totals.subscribers)}
          sub={`عبر كود خصم: ${totals.promoSubscribers} · مباشر: ${totals.directSubscribers}`}
          icon={<Users className="h-5 w-5 text-emerald-400" />}
          accent="emerald"
        />
        <KpiCard
          title="توزيع الخطط"
          value={`${totals.monthlySubscribers} / ${totals.yearlySubscribers}`}
          sub="شهري ($24.99) / سنوي ($99.99)"
          icon={<Calendar className="h-5 w-5 text-sky-400" />}
          accent="sky"
        />
        <KpiCard
          title="إجمالي الإيرادات التقديرية"
          value={formatUsd(totals.grossRevenue)}
          sub={`إجمالي الخصومات: ${formatUsd(totals.totalDiscounts)}`}
          icon={<DollarSign className="h-5 w-5 text-amber-400" />}
          accent="amber"
        />
        <KpiCard
          title="منشئو المحتوى والأكواد"
          value={`${totals.creatorsCount} منشئ`}
          sub={`أكواد نشطة: ${totals.activePromoCodesCount} من أصل ${totals.promoCodesCount}`}
          icon={<TrendingUp className="h-5 w-5 text-violet-400" />}
          accent="violet"
        />
      </div>

      {/* Tracks + Courses Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tracks */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <h3 className="text-base font-bold text-white mb-1">
            المشتركون حسب المسار (سعر موحد لجميع المسارات)
          </h3>
          <p className="text-xs text-slate-400 mb-5">
            الاشتراك الواحد يفتح النظام الغذائي والرياضي معاً في كل المسارات
          </p>
          <div className="space-y-4">
            {(Object.keys(byTrack) as TrackType[]).map((track) => {
              const count = byTrack[track];
              const pct = Math.round((count / maxTrackCount) * 100);
              return (
                <div key={track}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-200">
                      {TRACK_LABELS_AR[track]}
                    </span>
                    <span className="font-bold text-emerald-400">
                      {count} مشترك
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500 transition-all"
                      style={{ width: `${count === 0 ? 0 : Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Courses */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
          <h3 className="text-base font-bold text-white mb-1">
            الاشتراكات حسب الكورس
          </h3>
          <p className="text-xs text-slate-400 mb-5">
            الكورس الذي كان المستخدم يشاهده عند إتمام الاشتراك
          </p>
          {byCourse.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-500">
              لا توجد اشتراكات مسجلة حتى الآن.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pl-1">
              {byCourse.map((item) => (
                <div
                  key={item.courseId}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-2.5 text-sm"
                >
                  <span className="font-mono text-xs text-slate-300">
                    {item.courseId}
                  </span>
                  <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    {item.count} مشترك
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Top Creators Leaderboard */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white">
              أفضل منشئي المحتوى (حسب عدد المشتركين)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              اضغط على أي صانع محتوى لعرض إحصائياته التفصيلية وأكواده
            </p>
          </div>
          <Link
            href="/creators"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            <span>عرض الكل</span>
            <ArrowUpLeft className="h-3.5 w-3.5" />
          </Link>
        </div>

        {topCreators.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
            لم يتم إضافة منشئي محتوى بعد.{" "}
            <Link
              href="/creators"
              className="text-emerald-400 underline font-semibold"
            >
              أضف أول صانع محتوى
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-3 font-semibold">صانع المحتوى</th>
                  <th className="pb-3 font-semibold">المنصة</th>
                  <th className="pb-3 font-semibold">الأكواد</th>
                  <th className="pb-3 font-semibold">إجمالي المشتركين</th>
                  <th className="pb-3 font-semibold">شهري / سنوي</th>
                  <th className="pb-3 font-semibold">الإيرادات</th>
                  <th className="pb-3 font-semibold"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {topCreators.map((item) => (
                  <tr
                    key={item.creator.id}
                    className="hover:bg-slate-800/40 transition"
                  >
                    <td className="py-3 font-semibold text-white">
                      {item.creator.name}
                      {item.creator.handle && (
                        <span className="block text-xs font-normal text-slate-400">
                          {item.creator.handle}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-slate-300">
                      {item.creator.platform}
                    </td>
                    <td className="py-3 text-slate-300">
                      {item.activePromoCodesCount} نشط / {item.promoCodesCount}
                    </td>
                    <td className="py-3">
                      <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                        {item.totalSubscribers} مشترك
                      </span>
                    </td>
                    <td className="py-3 text-slate-300">
                      {item.monthlySubscribers} شهري · {item.yearlySubscribers}{" "}
                      سنوي
                    </td>
                    <td className="py-3 font-semibold text-amber-300">
                      {formatUsd(item.totalRevenue)}
                    </td>
                    <td className="py-3 text-left">
                      <Link
                        href={`/creators/${item.creator.id}`}
                        className="text-xs font-semibold text-emerald-400 hover:underline"
                      >
                        التفاصيل
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Subscriptions */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">أحدث الاشتراكات</h3>
          </div>
          <Link
            href="/subscribers"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            <span>السجل الكامل</span>
            <ArrowUpLeft className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentSubscriptions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-500">
            ستظهر هنا الاشتراكات فور تأكيدها من التطبيق عبر Google Play أو App
            Store.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="pb-3 font-semibold">التاريخ</th>
                  <th className="pb-3 font-semibold">الخطة</th>
                  <th className="pb-3 font-semibold">المسار</th>
                  <th className="pb-3 font-semibold">كود الخصم</th>
                  <th className="pb-3 font-semibold">صانع المحتوى</th>
                  <th className="pb-3 font-semibold">الخصم</th>
                  <th className="pb-3 font-semibold">السعر المدفوع</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {recentSubscriptions.map((sub) => (
                  <tr
                    key={sub.id}
                    className="hover:bg-slate-800/40 transition"
                  >
                    <td className="py-3 text-xs text-slate-400">
                      {formatDateAr(sub.createdAt)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          sub.planType === "yearly"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-sky-500/15 text-sky-300"
                        }`}
                      >
                        {PLAN_SHORT_AR[sub.planType]}
                      </span>
                    </td>
                    <td className="py-3 text-slate-300">
                      {TRACK_LABELS_AR[sub.track] || sub.track}
                    </td>
                    <td className="py-3">
                      {sub.promoCode ? (
                        <span className="font-mono text-xs rounded bg-amber-500/15 px-2 py-0.5 text-amber-300 font-bold">
                          {sub.promoCode}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">مباشر</span>
                      )}
                    </td>
                    <td className="py-3 text-slate-300">
                      {sub.creatorName || "—"}
                    </td>
                    <td className="py-3 text-rose-300">
                      {sub.discountApplied > 0
                        ? `-${formatUsd(sub.discountApplied)}`
                        : "—"}
                    </td>
                    <td className="py-3 font-bold text-white">
                      {formatUsd(sub.finalPrice)}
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

function KpiCard({
  title,
  value,
  sub,
  icon,
  accent,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  accent: "emerald" | "sky" | "amber" | "violet";
}) {
  const borderClass = {
    emerald: "border-emerald-500/25",
    sky: "border-sky-500/25",
    amber: "border-amber-500/25",
    violet: "border-violet-500/25",
  }[accent];

  return (
    <div
      className={`rounded-2xl border ${borderClass} bg-slate-900/90 p-5 shadow-sm`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400">{title}</span>
        <div className="rounded-xl bg-slate-950/80 p-2 border border-slate-800">
          {icon}
        </div>
      </div>
      <div className="mt-3 text-2xl font-extrabold text-white">{value}</div>
      <div className="mt-1.5 text-xs text-slate-400">{sub}</div>
    </div>
  );
}
