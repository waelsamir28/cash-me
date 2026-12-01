import { NextResponse } from "next/server";
import { getBootstrapData } from "@/db/bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getBootstrapData());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "تعذر تحميل البيانات" }, { status: 500 });
  }
}
