import { SITE } from "./config/site";

type Loc = "en" | "hi";

export function formatDate(iso: string | null | undefined, locale: Loc = "en"): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    timeZone: SITE.timezone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string | null | undefined, locale: Loc = "en"): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    timeZone: SITE.timezone,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** YYYY-MM-DD in Asia/Kolkata. */
export function istDateKey(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-CA", { timeZone: SITE.timezone }).format(d);
}

/** Combine a local IST date (YYYY-MM-DD) and time (HH:mm) into an ISO timestamp. */
export function istToIso(date: string, time: string): string {
  return new Date(`${date}T${time || "00:00"}:00+05:30`).toISOString();
}

export function hoursAgo(h: number, from = Date.now()): string {
  return new Date(from - h * 3600_000).toISOString();
}
