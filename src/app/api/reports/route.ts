import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { submitReport } from "@/lib/services/reports";
import { errorResponse, guard } from "@/lib/services/http";
import { clientIp, submitterHash } from "@/lib/security/request";

export async function POST(req: Request) {
  const blocked = guard(req, "report");
  if (blocked) return blocked;
  try {
    const { db, storage } = await getBackend();
    const result = await submitReport(db, storage, await req.json(), await submitterHash(clientIp(req.headers)));
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
