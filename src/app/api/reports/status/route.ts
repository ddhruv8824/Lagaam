import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { trackReport } from "@/lib/services/reports";
import { trackSchema } from "@/lib/validation";
import { errorResponse, guard } from "@/lib/services/http";

export async function GET(req: Request) {
  const blocked = guard(req, "track");
  if (blocked) return blocked;
  try {
    const parsed = trackSchema.safeParse({ tracking_id: new URL(req.url).searchParams.get("id") ?? "" });
    if (!parsed.success) return NextResponse.json({ error: "invalid_id" }, { status: 400 });
    const { db } = await getBackend();
    const status = await trackReport(db, parsed.data.tracking_id);
    return status ? NextResponse.json(status) : NextResponse.json({ error: "not_found" }, { status: 404 });
  } catch (e) {
    return errorResponse(e);
  }
}
