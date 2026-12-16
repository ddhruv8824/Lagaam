import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { submitGoodDeed } from "@/lib/services/reports";
import { errorResponse, guard } from "@/lib/services/http";
import { clientIp, submitterHash } from "@/lib/security/request";

export async function POST(req: Request) {
  const blocked = guard(req, "goodDeed");
  if (blocked) return blocked;
  try {
    const { db } = await getBackend();
    return NextResponse.json(await submitGoodDeed(db, await req.json(), await submitterHash(clientIp(req.headers))), { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
