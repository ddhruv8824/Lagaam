import { sessionSecret } from "../env";

export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}

/** One-way hash of the client IP so raw IPs are never stored. */
export async function submitterHash(ip: string): Promise<string> {
  const data = new TextEncoder().encode(`${sessionSecret()}::${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

/** Extra hosts allowed to post to the API — the public site (e.g. a portfolio domain that rewrites to this app). */
export function trustedHosts(): Set<string> {
  const hosts = new Set((process.env.TRUSTED_ORIGINS ?? "").split(",").map((h) => h.trim()).filter(Boolean));
  try {
    if (process.env.NEXT_PUBLIC_SITE_URL) hosts.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).host);
  } catch {}
  return hosts;
}

/** Reject cross-site form posts to state-changing JSON endpoints. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; still rate-limited + validated
  try {
    const host = new URL(origin).host;
    return host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")) || trustedHosts().has(host);
  } catch {
    return false;
  }
}
