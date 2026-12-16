import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { listBusSummaries } from "@/lib/services/public";

/** Public JSON registry (reviewed records only). */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const { db } = await getBackend();
  const data = await listBusSummaries(db, {
    q: sp.get("q") ?? undefined,
    district: sp.get("district") ?? undefined,
    violation: sp.get("violation") ?? undefined,
    type: sp.get("type") ?? undefined,
    from: sp.get("from") ?? undefined,
    to: sp.get("to") ?? undefined,
    sort: sp.get("sort") === "reviewed" ? "reviewed" : "latest",
    page: Number(sp.get("page") ?? 1),
  });
  return NextResponse.json(data);
}
