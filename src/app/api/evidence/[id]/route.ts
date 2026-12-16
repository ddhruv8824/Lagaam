import { NextResponse } from "next/server";
import { getBackend } from "@/lib/data";
import { getPublicEvidence } from "@/lib/services/public";
import { getPrivateEvidence } from "@/lib/services/admin";
import { getSession } from "@/lib/auth/server";
import { hasRole } from "@/lib/auth/session";

/**
 * Evidence access control:
 *  - ?view=private → original file, moderators/admins only (signed URL, 5 min).
 *  - default       → moderated public copy, only if published + redaction confirmed + report approved.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/evidence/[id]">) {
  const { id } = await ctx.params;
  const { db, storage } = await getBackend();
  const wantPrivate = new URL(req.url).searchParams.get("view") === "private";

  let file: { bytes?: Uint8Array; url?: string } | null = null;
  let mime = "application/octet-stream";
  let cache = "private, no-store";

  if (wantPrivate) {
    const session = await getSession();
    if (!hasRole(session, "moderator")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const ev = await getPrivateEvidence(db, session, id);
    if (!ev) return NextResponse.json({ error: "not_found" }, { status: 404 });
    file = await storage.readPrivate(ev.storage_path);
    mime = ev.mime_type;
  } else {
    const ev = await getPublicEvidence(db, id);
    if (!ev) return NextResponse.json({ error: "not_found" }, { status: 404 });
    file = await storage.readPublic(ev.public_path!);
    mime = ev.mime_type;
    cache = "public, max-age=300";
  }

  if (!file) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (file.url) return NextResponse.redirect(file.url, { status: 302, headers: { "Cache-Control": "no-store" } });
  return new NextResponse(file.bytes as BodyInit, {
    headers: {
      "Content-Type": mime,
      "Cache-Control": cache,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; sandbox",
    },
  });
}
