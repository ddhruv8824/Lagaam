import "server-only";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, hasRole, signSession, verifySession, type Session } from "./session";
import { isLiveMode } from "../env";
import { getBackend } from "../data";

export const DEMO_ACCOUNTS = [
  { email: "admin@lagaam.demo", id: "demo-admin", role: "admin" as const, label: "Demo Admin" },
  { email: "moderator@lagaam.demo", id: "demo-moderator", role: "moderator" as const, label: "Demo Moderator" },
];

export function demoPassword() {
  return process.env.DEMO_ADMIN_PASSWORD || "lagaam-demo";
}

export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireRole(role: "moderator" | "admin"): Promise<Session> {
  const s = await getSession();
  if (!s) throw new AuthError(401, "Sign in required");
  if (!hasRole(s, role)) throw new AuthError(403, "Insufficient role");
  return s;
}

/** Verify credentials and return a session payload (does not set cookies). */
export async function authenticate(email: string, password: string): Promise<Omit<Session, "exp"> | null> {
  if (!isLiveMode()) {
    const acct = DEMO_ACCOUNTS.find((a) => a.email === email.toLowerCase());
    if (!acct || password !== demoPassword()) return null;
    return { sub: acct.id, role: acct.role, label: acct.label };
  }
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await anon.auth.signInWithPassword({ email, password });
  if (error || !data.user) return null;
  const { db } = await getBackend();
  const user = await db.get("users", data.user.id);
  if (!user || (user.role !== "admin" && user.role !== "moderator")) return null;
  return { sub: user.id, role: user.role, label: user.display_name ?? user.email ?? "Moderator" };
}

export async function startSession(s: Omit<Session, "exp">) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(s), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
