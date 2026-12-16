import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { demoPutFile } from "@/lib/data/demo-db";
import { maxBytesFor, mimeCompatible, sniffMime } from "@/lib/security/file-type";
import { sameOrigin } from "@/lib/security/request";

/** Demo-mode upload target. In live mode the browser uploads straight to a Supabase signed URL. */
export async function PUT(req: Request, ctx: RouteContext<"/api/uploads/[id]">) {
  const { id } = await ctx.params;
  const { db, storage } = await getBackend();
  if (storage.mode !== "demo") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const ev = await db.get("evidence", id);
  if (!ev || ev.report_id) return NextResponse.json({ error: "invalid_slot" }, { status: 404 });
  if (await storage.inspect(ev.storage_path)) return NextResponse.json({ error: "already_uploaded" }, { status: 409 });
  const declared = Number(req.headers.get("content-length") ?? 0);
  const limit = maxBytesFor(ev.mime_type, true);
  if (declared > limit) return NextResponse.json({ error: "file_too_large" }, { status: 413 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.byteLength > limit) return NextResponse.json({ error: "file_too_large" }, { status: 413 });
  if (!mimeCompatible(ev.mime_type, sniffMime(bytes.slice(0, 64)))) {
    return NextResponse.json({ error: "type_mismatch" }, { status: 415 });
  }
  demoPutFile(ev.storage_path, bytes, ev.mime_type);
  return NextResponse.json({ ok: true });
}
