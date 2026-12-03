/**
 * يُنفَّذ مرة واحدة عند إقلاع سيرفر Next (نسخة الويندوز: next start داخل EXE).
 * يشغّل وجدول النسخ الاحتياطي التلقائي — لا يؤثر على بناء المشروع ولا على الويب.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startAutoBackup } = await import("@/lib/auto-backup");
    startAutoBackup();
  }
}