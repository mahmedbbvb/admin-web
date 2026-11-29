"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart2,
  Edit3,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { CREATOR_PLATFORMS } from "@/lib/constants";
import { formatUsd } from "@/lib/format";
import type { Creator, CreatorStatsSummary } from "@/lib/types";

export function CreatorsClient({
  initialCreators,
}: {
  initialCreators: CreatorStatsSummary[];
}) {
  const [creators, setCreators] = useState<CreatorStatsSummary[]>(initialCreators);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Creator | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState<string>("YouTube");
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");
  const [active, setActive] = useState(true);

  async function refresh() {
    const res = await fetch("/api/admin/creators", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { creators: CreatorStatsSummary[] };
      setCreators(data.creators);
    }
  }

  function openCreate() {
    setEditing(null);
    setName("");
    setHandle("");
    setPlatform("YouTube");
    setContact("");
    setNotes("");
    setActive(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(c: Creator) {
    setEditing(c);
    setName(c.name);
    setHandle(c.handle || "");
    setPlatform(c.platform || "YouTube");
    setContact(c.contact || "");
    setNotes(c.notes || "");
    setActive(c.active);
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editing
        ? `/api/admin/creators/${editing.id}`
        : "/api/admin/creators";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          handle,
          platform,
          contact,
          notes,
          active,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "حدث خطأ أثناء الحفظ");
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

  async function toggleActive(c: Creator) {
    await fetch(`/api/admin/creators/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !c.active }),
    });
    await refresh();
  }

  async function handleDelete(c: Creator) {
    if (!confirm(`هل أنت متأكد من حذف صانع المحتوى "${c.name}"؟`)) return;
    await fetch(`/api/admin/creators/${c.id}`, { method: "DELETE" });
    await refresh();
  }

  const filtered = creators.filter((item) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      item.creator.name.toLowerCase().includes(q) ||
      item.creator.handle.toLowerCase().includes(q) ||
      item.creator.platform.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            إدارة منشئي المحتوى
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            أضف منشئي المحتوى وتابع كم مشترك جابه كل صانع محتوى عبر أكواد الخصم
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة صانع محتوى</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بالاسم أو الحساب أو المنصة..."
          className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 pr-10 pl-4 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
          <p className="text-slate-400 text-sm">لا يوجد منشئو محتوى مطابقون.</p>
          <button
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            <span>أضف صانع محتوى جديد</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-slate-950/60">
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="px-4 py-3.5 font-semibold">صانع المحتوى</th>
                  <th className="px-4 py-3.5 font-semibold">المنصة</th>
                  <th className="px-4 py-3.5 font-semibold">أكواد الخصم</th>
                  <th className="px-4 py-3.5 font-semibold">المشتركون</th>
                  <th className="px-4 py-3.5 font-semibold">شهري / سنوي</th>
                  <th className="px-4 py-3.5 font-semibold">الإيرادات</th>
                  <th className="px-4 py-3.5 font-semibold">الحالة</th>
                  <th className="px-4 py-3.5 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((item) => (
                  <tr
                    key={item.creator.id}
                    className="hover:bg-slate-800/40 transition"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/creators/${item.creator.id}`}
                        className="font-bold text-white hover:text-emerald-400 transition"
                      >
                        {item.creator.name}
                      </Link>
                      {item.creator.handle && (
                        <div className="text-xs text-slate-400">
                          {item.creator.handle}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">
                      {item.creator.platform}
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">
                      {item.activePromoCodesCount} نشط / {item.promoCodesCount}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                        {item.totalSubscribers} مشترك
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-300">
                      {item.monthlySubscribers} شهري · {item.yearlySubscribers}{" "}
                      سنوي
                    </td>
                    <td className="px-4 py-3.5 font-bold text-amber-300">
                      {formatUsd(item.totalRevenue)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          item.creator.active
                            ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                            : "border-slate-600 bg-slate-700/40 text-slate-400"
                        }`}
                      >
                        {item.creator.active ? "نشط" : "متوقف"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/creators/${item.creator.id}`}
                          title="إحصائيات صانع المحتوى"
                          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <BarChart2 className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => openEdit(item.creator)}
                          title="تعديل"
                          className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => toggleActive(item.creator)}
                          title={item.creator.active ? "إيقاف" : "تفعيل"}
                          className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                        >
                          {item.creator.active ? (
                            <UserX className="h-4 w-4 text-amber-400" />
                          ) : (
                            <UserCheck className="h-4 w-4 text-emerald-400" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDelete(item.creator)}
                          title="حذف"
                          className="rounded-lg border border-slate-700 p-1.5 text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-white">
                {editing ? "تعديل صانع المحتوى" : "إضافة صانع محتوى جديد"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الاسم *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: أحمد فيتنس"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    اسم الحساب / القناة
                  </label>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@ahmedfit"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    المنصة الرئيسية
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {CREATOR_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  وسيلة التواصل (اختياري)
                </label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="بريد إلكتروني أو واتساب"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  ملاحظات (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="تفاصيل الاتفاق أو نسبة العمولة..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 accent-emerald-500"
                />
                <span>صانع المحتوى نشط</span>
              </label>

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
                  {saving ? "جاري الحفظ..." : editing ? "حفظ التعديلات" : "إضافة"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
