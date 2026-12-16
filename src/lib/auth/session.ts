import type { UserRole } from "../types";
import { sessionSecret } from "../env";

export const SESSION_COOKIE = "lagaam_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

export interface Session {
  sub: string;
  label: string;
  role: UserRole;
  exp: number;
}

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function key() {
  return crypto.subtle.importKey("raw", enc.encode(sessionSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(s: Omit<Session, "exp">, ttl = SESSION_TTL_SECONDS): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ ...s, exp: Math.floor(Date.now() / 1000) + ttl })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(), enc.encode(payload)));
  return `${payload}.${b64url(sig)}`;
}

export async function verifySession(token: string | undefined | null): Promise<Session | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), fromB64url(sig) as BufferSource, enc.encode(payload));
    if (!ok) return null;
    const s = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as Session;
    if (typeof s.exp !== "number" || s.exp < Date.now() / 1000) return null;
    if (!["moderator", "admin"].includes(s.role)) return null;
    return s;
  } catch {
    return null;
  }
}

/** Role hierarchy check. */
export function hasRole(session: Session | null, required: "moderator" | "admin"): boolean {
  if (!session) return false;
  if (required === "moderator") return session.role === "moderator" || session.role === "admin";
  return session.role === "admin";
}
