import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { createUploads } from "@/lib/services/reports";
import { errorResponse, guard } from "@/lib/services/http";

/** Step 1 of evidence upload: validate declared files and issue private upload slots. */
export async function POST(req: Request) {
  const blocked = guard(req, "upload");
  if (blocked) return blocked;
  try {
    const { db, storage } = await getBackend();
    const slots = await createUploads(db, storage, await req.json());
    return NextResponse.json({ slots });
  } catch (e) {
    return errorResponse(e);
  }
}
