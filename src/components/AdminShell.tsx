"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Database,
  Dumbbell,
  LogOut,
  Menu,
  Receipt,
  Tag,
  Users,
  X,
} from "lucide-react";
import type { StorageMode } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "لوحة الإحصائيات", icon: BarChart3 },
  { href: "/creators", label: "منشئو المحتوى", icon: Users },
  { href: "/promo-codes", label: "أكواد الخصم", icon: Tag },
  { href: "/subscribers", label: "المشتركون والنسخ الاحتياطي", icon: Receipt },
];

export function AdminShell({
  children,
  storageMode,
}: {
  children: React.ReactNode;
  storageMode?: StorageMode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-slate-900/95 backdrop-blur px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <div className="font-bold text-base leading-tight">FitLife Admin</div>
            <div className="text-[11px] text-slate-400">
              $24.99 شهري · $99.99 سنوي
            </div>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg border border-slate-700 p-2 text-slate-200 hover:bg-slate-800"
          aria-label="القائمة"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 right-0 z-40 w-72 transform border-l border-slate-800 bg-slate-900/95 backdrop-blur transition-transform duration-200 lg:static lg:translate-x-0 flex flex-col ${
          mobileOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-950/50">
              <Dumbbell className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                FitLife Admin
              </h1>
              <p className="text-xs text-slate-400">
                إدارة الاشتراكات ومنشئي المحتوى
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs">
            <div className="font-semibold text-emerald-300">
              النظام الموحد (غذاء + رياضة)
            </div>
            <div className="mt-1 flex items-center justify-between text-slate-300">
              <span>شهري: $24.99</span>
              <span>سنوي: $99.99</span>
            </div>
            <div className="mt-1 text-[11px] text-emerald-400/90">
              خصم منشئ المحتوى الافتراضي: $4.99
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          {storageMode && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-400">
              <Database className="h-4 w-4 text-sky-400 shrink-0" />
              <span>
                التخزين:{" "}
                <strong className="text-slate-200">
                  {storageMode === "vercel-blob"
                    ? "Vercel Blob (JSON)"
                    : storageMode === "vercel-unconfigured"
                      ? "غير مربوط (يلزم Blob)"
                      : "ملفات JSON محلية"}
                </strong>
              </span>
            </div>
          )}

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-rose-500/20 hover:border-rose-500/40 hover:text-rose-200 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{loggingOut ? "جاري الخروج..." : "تسجيل الخروج"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {storageMode === "vercel-unconfigured" && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <div className="font-bold text-amber-300">
                تنبيه مهم: لم يتم ربط تخزين Vercel Blob لحفظ ملفات JSON بعد
              </div>
              <p className="mt-1 text-xs text-amber-100/90 leading-relaxed">
                سيرفرات Vercel للقراءة فقط ولا تحفظ ملفات على القرص المحلي. لتفعيل الحفظ الدائم في ملفات JSON خلال ثوانٍ: افتح مشروعك على{" "}
                <strong>Vercel</strong> ← تبويب <strong>Storage</strong> ← اضغط{" "}
                <strong>Create Database</strong> ← اختر{" "}
                <strong>Blob</strong> ← اربطه بالمشروع (سيتم إضافة{" "}
                <code className="rounded bg-black/30 px-1 py-0.5">
                  BLOB_READ_WRITE_TOKEN
                </code>{" "}
                تلقائياً) ← ثم اضغط <strong>Redeploy</strong>.
              </p>
            </div>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
