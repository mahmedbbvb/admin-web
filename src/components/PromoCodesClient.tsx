"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Edit3,
  Infinity as InfinityIcon,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PromoStatusBadge } from "@/components/StatusBadge";
import {
  defaultPromoProductForPlan,
  UNIFIED_PRICING,
} from "@/lib/constants";
import { formatDateAr, formatUsd } from "@/lib/format";
import type {
  Creator,
  PlanType,
  PromoCodeWithMeta,
  PromoComputedStatus,
} from "@/lib/types";

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PromoCodesClient({
  initialPromoCodes,
  creators,
  preselectedCreatorId,
}: {
  initialPromoCodes: PromoCodeWithMeta[];
  creators: Creator[];
  preselectedCreatorId?: string;
}) {
  const [promoCodes, setPromoCodes] =
    useState<PromoCodeWithMeta[]>(initialPromoCodes);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [creatorFilter, setCreatorFilter] = useState<string>(
    preselectedCreatorId || "all",
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(Boolean(preselectedCreatorId));
  const [editing, setEditing] = useState<PromoCodeWithMeta | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form fields
  const [code, setCode] = useState("");
  const [creatorId, setCreatorId] = useState<string>(
    preselectedCreatorId || "",
  );
  const [discountAmount, setDiscountAmount] = useState<string>(
    String(UNIFIED_PRICING.defaultCreatorDiscount),
  );
  const [applyMonthly, setApplyMonthly] = useState(true);
  const [applyYearly, setApplyYearly] = useState(true);

  const [isUnlimitedUses, setIsUnlimitedUses] = useState(true);
  const [maxUses, setMaxUses] = useState<string>("100");

  const [isUnlimitedDuration, setIsUnlimitedDuration] = useState(true);
  const [durationMode, setDurationMode] = useState<"days" | "date">("days");
  const [durationDays, setDurationDays] = useState<string>("30");
  const [expiresAtLocal, setExpiresAtLocal] = useState<string>("");

  const [oneUsePerDevice, setOneUsePerDevice] = useState(true);
  const [active, setActive] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [storeProductMonthly, setStoreProductMonthly] = useState("");
  const [storeProductYearly, setStoreProductYearly] = useState("");

  async function refresh() {
    const res = await fetch("/api/admin/promo-codes", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { promoCodes: PromoCodeWithMeta[] };
      setPromoCodes(data.promoCodes);
    }
  }

  function generateCode() {
    const selectedCreator = creators.find((c) => c.id === creatorId);
    const prefix = selectedCreator
      ? selectedCreator.handle
          .replace(/^@/, "")
          .replace(/[^A-Za-z0-9]/g, "")
          .toUpperCase()
          .slice(0, 6) || "FIT"
      : "FIT";
    const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
    setCode(`${prefix}${suffix}`);
  }

  function openCreate() {
    setEditing(null);
    setCode("");
    setCreatorId(preselectedCreatorId || "");
    setDiscountAmount(String(UNIFIED_PRICING.defaultCreatorDiscount));
    setApplyMonthly(true);
    setApplyYearly(true);
    setIsUnlimitedUses(true);
    setMaxUses("100");
    setIsUnlimitedDuration(true);
    setDurationMode("days");
    setDurationDays("30");
    setExpiresAtLocal("");
    setOneUsePerDevice(true);
    setActive(true);
    setShowAdvanced(false);
    setStoreProductMonthly("");
    setStoreProductYearly("");
    setError(null);
    setModalOpen(true);
  }

  function openEdit(item: PromoCodeWithMeta) {
    setEditing(item);
    setCode(item.code);
    setCreatorId(item.creatorId || "");
    setDiscountAmount(String(item.discountAmount));
    setApplyMonthly(item.applicablePlans.includes("monthly"));
    setApplyYearly(item.applicablePlans.includes("yearly"));
    setIsUnlimitedUses(item.isUnlimitedUses);
    setMaxUses(String(item.maxUses ?? 100));
    setIsUnlimitedDuration(item.isUnlimitedDuration);
    setDurationMode("date");
    setDurationDays("30");
    setExpiresAtLocal(toDatetimeLocal(item.expiresAt));
    setOneUsePerDevice(item.oneUsePerDevice);
    setActive(item.active);
    setShowAdvanced(false);
    setStoreProductMonthly(item.storeProductIdMonthly);
    setStoreProductYearly(item.storeProductIdYearly);
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const applicablePlans: PlanType[] = [];
    if (applyMonthly) applicablePlans.push("monthly");
    if (applyYearly) applicablePlans.push("yearly");
    if (applicablePlans.length === 0) {
      setError("اختر خطة واحدة على الأقل (شهري أو سنوي)");
      return;
    }

    const parsedDiscount = parseFloat(discountAmount);
    if (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0) {
      setError("أدخل قيمة خصم صحيحة أكبر من صفر");
      return;
    }

    const payload: Record<string, unknown> = {
      code: code.trim().toUpperCase(),
      creatorId: creatorId || null,
      discountAmount: parsedDiscount,
      applicablePlans,
      isUnlimitedUses,
      maxUses: isUnlimitedUses ? null : Math.max(1, parseInt(maxUses, 10) || 1),
      isUnlimitedDuration,
      oneUsePerDevice,
      active,
      storeProductIdMonthly: storeProductMonthly.trim(),
      storeProductIdYearly: storeProductYearly.trim(),
    };

    if (!isUnlimitedDuration) {
      if (durationMode === "days") {
        const d = parseInt(durationDays, 10);
        if (!Number.isFinite(d) || d <= 0) {
          setError("أدخل عدد أيام صالح");
          return;
        }
        payload.durationDays = d;
      } else {
        if (!expiresAtLocal) {
          setError("حدد تاريخ ووقت الانتهاء");
          return;
        }
        payload.expiresAt = new Date(expiresAtLocal).toISOString();
      }
    } else {
      payload.expiresAt = null;
    }

    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/promo-codes/${editing.id}`
        : "/api/admin/promo-codes";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "فشل حفظ كود الخصم");
        return;
      }
      setModalOpen(false);
      await refresh();
    } catch {
      setError("تعذر الاتصال بالسيرفر");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: PromoCodeWithMeta) {
    await fetch(`/api/admin/promo-codes/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !item.active }),
    });
    await refresh();
  }

  async function handleDelete(item: PromoCodeWithMeta) {
    if (!confirm(`حذف كود الخصم "${item.code}" نهائياً؟`)) return;
    await fetch(`/api/admin/promo-codes/${item.id}`, { method: "DELETE" });
    await refresh();
  }

  async function copyCode(item: PromoCodeWithMeta) {
    await navigator.clipboard.writeText(item.code);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const filtered = promoCodes.filter((item) => {
    if (
      statusFilter !== "all" &&
      item.status !== (statusFilter as PromoComputedStatus)
    ) {
      return false;
    }
    if (creatorFilter !== "all") {
      if (creatorFilter === "none" && item.creatorId !== null) return false;
      if (creatorFilter !== "none" && item.creatorId !== creatorFilter) {
        return false;
      }
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        (item.creatorName || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const previewDiscount = Math.max(0, parseFloat(discountAmount) || 0);
  const previewMonthlyFinal = Math.max(
    0,
    UNIFIED_PRICING.monthly - previewDiscount,
  );
  const previewYearlyFinal = Math.max(
    0,
    UNIFIED_PRICING.yearly - previewDiscount,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            إدارة أكواد الخصم
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            تحكم كامل بقيمة الخصم، عدد المستخدمين (محدود أو لا نهائي)، ومدة
            الصلاحية (محددة أو للأبد)
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          <span>إنشاء كود خصم جديد</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث بالكود أو اسم صانع المحتوى..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pr-10 pl-4 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="all">كل الحالات</option>
          <option value="active">نشط فقط</option>
          <option value="paused">متوقف مؤقتاً</option>
          <option value="expired">منتهي المدة</option>
          <option value="exhausted">اكتمل العدد</option>
        </select>

        <select
          value={creatorFilter}
          onChange={(e) => setCreatorFilter(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="all">كل منشئي المحتوى</option>
          <option value="none">أكواد عامة (بدون منشئ)</option>
          {creators.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <p className="text-slate-400 text-sm">لا توجد أكواد خصم مطابقة.</p>
          <button
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            <span>إنشاء أول كود خصم</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-slate-950/60">
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="px-4 py-3.5 font-semibold">الكود</th>
                  <th className="px-4 py-3.5 font-semibold">صانع المحتوى</th>
                  <th className="px-4 py-3.5 font-semibold">مبلغ الخصم</th>
                  <th className="px-4 py-3.5 font-semibold">الخطط</th>
                  <th className="px-4 py-3.5 font-semibold">
                    المستخدمون / الحد
                  </th>
                  <th className="px-4 py-3.5 font-semibold">الصلاحية</th>
                  <th className="px-4 py-3.5 font-semibold">الحالة</th>
                  <th className="px-4 py-3.5 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((item) => {
                  const pct =
                    !item.isUnlimitedUses && item.maxUses
                      ? Math.min(
                          100,
                          Math.round((item.usedCount / item.maxUses) * 100),
                        )
                      : null;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-800/40 transition"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-extrabold text-amber-300">
                            {item.code}
                          </span>
                          <button
                            onClick={() => copyCode(item)}
                            title="نسخ الكود"
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                          >
                            {copiedId === item.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {item.creatorId && item.creatorName ? (
                          <Link
                            href={`/creators/${item.creatorId}`}
                            className="font-semibold text-emerald-400 hover:underline"
                          >
                            {item.creatorName}
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-500">كود عام</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-white">
                          -{formatUsd(item.discountAmount)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          الإيراد: {formatUsd(item.totalRevenue)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-300">
                        {item.applicablePlans.includes("monthly") &&
                        item.applicablePlans.includes("yearly")
                          ? "شهري + سنوي"
                          : item.applicablePlans.includes("monthly")
                            ? "شهري فقط"
                            : "سنوي فقط"}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 font-semibold text-white">
                          <span>{item.usedCount}</span>
                          <span className="text-slate-500">/</span>
                          {item.isUnlimitedUses ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 text-xs">
                              <InfinityIcon className="h-4 w-4" />
                              لا نهائي
                            </span>
                          ) : (
                            <span>{item.maxUses}</span>
                          )}
                        </div>
                        {pct !== null && (
                          <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 100 ? "bg-rose-500" : "bg-emerald-500"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {item.isUnlimitedDuration ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-0.5 font-semibold text-sky-300">
                            متاح للأبد
                          </span>
                        ) : (
                          <span className="text-slate-300">
                            حتى {formatDateAr(item.expiresAt)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <PromoStatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => openEdit(item)}
                            title="تعديل"
                            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => toggleActive(item)}
                            title={item.active ? "إيقاف مؤقت" : "تفعيل"}
                            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                          >
                            {item.active ? (
                              <PauseCircle className="h-4 w-4 text-amber-400" />
                            ) : (
                              <PlayCircle className="h-4 w-4 text-emerald-400" />
                            )}
                          </button>
                          <button
                            onClick={() => handleDelete(item)}
                            title="حذف"
                            className="rounded-lg border border-slate-700 p-1.5 text-rose-400 hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Promo Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-white">
                {editing ? `تعديل الكود ${editing.code}` : "إنشاء كود خصم جديد"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Code + Creator */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    كود الخصم (حروف إنجليزية وأرقام) *
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="مثال: AHMED5"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm uppercase text-white focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={generateCode}
                      title="توليد كود عشوائي"
                      className="rounded-xl border border-slate-700 bg-slate-800 px-3 text-emerald-400 hover:bg-slate-700"
                    >
                      <Sparkles className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    صانع المحتوى
                  </label>
                  <select
                    value={creatorId}
                    onChange={(e) => setCreatorId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">كود عام (بدون صانع محتوى)</option>
                    {creators.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.handle ? `(${c.handle})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Discount Amount + Live Price Preview */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      مبلغ الخصم بالدولار ($) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max="99"
                      required
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-emerald-300 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>الشهري بعد الخصم:</span>
                      <span className="font-bold text-emerald-400">
                        <s className="text-slate-500 ml-1">$24.99</s>
                        {applyMonthly ? formatUsd(previewMonthlyFinal) : "$24.99"}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>السنوي بعد الخصم:</span>
                      <span className="font-bold text-emerald-400">
                        <s className="text-slate-500 ml-1">$99.99</s>
                        {applyYearly ? formatUsd(previewYearlyFinal) : "$99.99"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyMonthly}
                      onChange={(e) => setApplyMonthly(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span>يطبق على الاشتراك الشهري</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyYearly}
                      onChange={(e) => setApplyYearly(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span>يطبق على الاشتراك السنوي</span>
                  </label>
                </div>
              </div>

              {/* Usage Limit Control */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    الحد الأقصى لعدد المستخدمين
                  </span>
                  <label className="flex items-center gap-2 text-xs font-semibold text-emerald-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isUnlimitedUses}
                      onChange={(e) => setIsUnlimitedUses(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span>عدد لا نهائي من المستخدمين (∞)</span>
                  </label>
                </div>

                {!isUnlimitedUses && (
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      كم مستخدم يمكنه استخدام هذا الكود؟
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={maxUses}
                      onChange={(e) => setMaxUses(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Validity Duration Control */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    مدة صلاحية الكود
                  </span>
                  <label className="flex items-center gap-2 text-xs font-semibold text-sky-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isUnlimitedDuration}
                      onChange={(e) => setIsUnlimitedDuration(e.target.checked)}
                      className="h-4 w-4 accent-sky-500"
                    />
                    <span>متاح للأبد (بدون تاريخ انتهاء)</span>
                  </label>
                </div>

                {!isUnlimitedDuration && (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setDurationMode("days")}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold border ${
                          durationMode === "days"
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                            : "border-slate-700 text-slate-400"
                        }`}
                      >
                        مدة بالأيام من الآن
                      </button>
                      <button
                        type="button"
                        onClick={() => setDurationMode("date")}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-semibold border ${
                          durationMode === "date"
                            ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                            : "border-slate-700 text-slate-400"
                        }`}
                      >
                        تاريخ انتهاء محدد
                      </button>
                    </div>

                    {durationMode === "days" ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {[7, 14, 30, 90, 365].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setDurationDays(String(d))}
                              className={`rounded-lg px-2.5 py-1 text-xs border ${
                                durationDays === String(d)
                                  ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                                  : "border-slate-700 text-slate-400 hover:bg-slate-800"
                              }`}
                            >
                              {d} يوم
                            </button>
                          ))}
                        </div>
                        <input
                          type="number"
                          min="1"
                          required
                          value={durationDays}
                          onChange={(e) => setDurationDays(e.target.value)}
                          placeholder="عدد الأيام"
                          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <input
                        type="datetime-local"
                        required
                        value={expiresAtLocal}
                        onChange={(e) => setExpiresAtLocal(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Extra Toggles */}
              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={oneUsePerDevice}
                    onChange={(e) => setOneUsePerDevice(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span>مرة واحدة فقط لكل جهاز</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span>الكود نشط ومُفعّل</span>
                </label>
              </div>

              {/* Advanced Store Product IDs */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="text-xs font-semibold text-slate-400 hover:text-emerald-400"
                >
                  {showAdvanced
                    ? "إخفاء إعدادات معرفات المتجر (Google Play / App Store)"
                    : "إعدادات متقدمة: معرفات المتجر (تُملأ تلقائياً)"}
                </button>
                {showAdvanced && (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        معرف الشهري المخفض (SKU)
                      </label>
                      <input
                        type="text"
                        value={storeProductMonthly}
                        onChange={(e) => setStoreProductMonthly(e.target.value)}
                        placeholder={defaultPromoProductForPlan(
                          "monthly",
                          previewDiscount || 4.99,
                        )}
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        معرف السنوي المخفض (SKU)
                      </label>
                      <input
                        type="text"
                        value={storeProductYearly}
                        onChange={(e) => setStoreProductYearly(e.target.value)}
                        placeholder={defaultPromoProductForPlan(
                          "yearly",
                          previewDiscount || 4.99,
                        )}
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {saving ? "جاري الحفظ..." : editing ? "حفظ التغييرات" : "إنشاء الكود"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
