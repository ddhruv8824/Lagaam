import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { createCorrection } from "@/lib/services/reports";
import { errorResponse, guard } from "@/lib/services/http";

export async function POST(req: Request) {
  const blocked = guard(req, "correction");
  if (blocked) return blocked;
  try {
    const { db } = await getBackend();
    return NextResponse.json(await createCorrection(db, await req.json()), { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
