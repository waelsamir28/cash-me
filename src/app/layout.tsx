import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cash-Me | كاش مي — نظام المبيعات ونقاط البيع",
  description: "Cash-Me — نظام عربي متكامل لإدارة المبيعات والمشتريات والمخزون والحسابات — تصميم وتنفيذ م/وائل الجمال",
  icons: { icon: "/favicon.ico", apple: "/app-logo.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1e293b" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
