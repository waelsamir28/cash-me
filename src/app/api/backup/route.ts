import { NextResponse } from "next/server";
import { getBootstrapData } from "@/db/bootstrap";
import { ensureSchema } from "@/db";

export const dynamic = "force-dynamic";
export async function GET() {
  await ensureSchema();
  const data = await getBootstrapData();
  return new NextResponse(JSON.stringify({ application: "CASH YOU", version: 1, exportedAt: new Date().toISOString(), data }, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="cashyou-backup-${new Date().toISOString().slice(0, 10)}.json"` },
  });
}
