import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FitLife Admin — إدارة منشئي المحتوى وأكواد الخصم",
  description:
    "لوحة تحكم FitLife لإدارة منشئي المحتوى، أكواد الخصم، وإحصائيات المشتركين في الكورسات.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-slate-950 text-slate-100">
        {children}
      </body>
    </html>
  );
}
