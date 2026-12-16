import "server-only";
import type { Db, ObjectStorage } from "./db";
import { demoDb, demoStorage } from "./demo-db";
import { isLiveMode } from "../env";

let cached: { db: Db; storage: ObjectStorage } | null = null;

export async function getBackend(): Promise<{ db: Db; storage: ObjectStorage }> {
  if (cached) return cached;
  if (isLiveMode()) {
    const m = await import("./supabase-db");
    cached = { db: m.supabaseDb, storage: m.supabaseStorage };
  } else {
    cached = { db: demoDb, storage: demoStorage };
  }
  return cached;
}
