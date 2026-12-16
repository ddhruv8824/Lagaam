/**
 * Demo mode is the default: it needs no credentials and serves clearly
 * labelled sample data from memory. Live mode turns on automatically when the
 * Supabase URL, anon key and service-role key are all present, unless
 * LAGAAM_DEMO_MODE=true forces demo mode.
 */
export function isLiveMode(): boolean {
  if (process.env.LAGAAM_DEMO_MODE === "true") return false;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production" && isLiveMode()) {
    throw new Error("SESSION_SECRET (>= 32 chars) is required in live mode.");
  }
  return "lagaam-demo-only-session-secret-change-me-0000";
}
