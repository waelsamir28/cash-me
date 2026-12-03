import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * يعيد عنوان الخادم القابل للوصول من خارج الجهاز (مثل هاتف على نفس الشبكة)،
 * حتى يستطيع ماسح الكاميرا توليد رمز QR يفتحه الموبايل ليستعمل كاميرته.
 */
function hostFrom(headers: Headers) {
  const direct =
    headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    headers.get("x-real-host")?.trim() ||
    headers.get("host")?.trim() ||
    "";
  const host = direct || process.env.NEXT_PUBLIC_SERVER_URL || "";
  if (!host) return "";
  return `http://${host}`;
}

export async function GET(request: Request) {
  const url = hostFrom(request.headers);
  return NextResponse.json({ url });
}