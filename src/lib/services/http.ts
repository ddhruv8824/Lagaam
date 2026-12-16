import { NextResponse } from "next/server";
import { ServiceError } from "./common";
import { AuthError } from "../auth/server";
import { rateLimit, type LimitName } from "../security/rate-limit";
import { clientIp, sameOrigin } from "../security/request";

export function errorResponse(e: unknown) {
  if (e instanceof ServiceError) return NextResponse.json({ error: e.code, message: e.message }, { status: e.status });
  if (e instanceof AuthError) return NextResponse.json({ error: "auth", message: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: "internal" }, { status: 500 });
}

/** Origin check + per-IP rate limit for public mutating endpoints. Returns a Response to short-circuit. */
export function guard(req: Request, limit: LimitName): NextResponse | null {
  if (!sameOrigin(req)) return NextResponse.json({ error: "bad_origin" }, { status: 403 });
  const rl = rateLimit(limit, clientIp(req.headers));
  if (!rl.ok) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }
  return null;
}
