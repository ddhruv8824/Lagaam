import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Db, ObjectStorage, Where } from "./db";

/**
 * Live adapter. Uses the SERVICE ROLE key, which bypasses RLS — therefore it
 * is imported only by server code ("server-only") and every public read goes
 * through services/ that strip private columns. RLS policies in the
 * migrations remain the second line of defence for any anon-key access.
 */
let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

const PRIVATE_BUCKET = process.env.SUPABASE_PRIVATE_BUCKET ?? "evidence-private";
const PUBLIC_BUCKET = process.env.SUPABASE_PUBLIC_BUCKET ?? "evidence-public";

function applyWhere<Q extends { eq: (c: string, v: unknown) => Q; in: (c: string, v: unknown[]) => Q }>(q: Q, where?: Where<unknown>): Q {
  if (!where) return q;
  for (const [k, v] of Object.entries(where)) {
    q = Array.isArray(v) ? q.in(k, v) : q.eq(k, v);
  }
  return q;
}

function check(error: { message: string } | null) {
  if (error) throw new Error(`Database error: ${error.message}`);
}

export const supabaseDb: Db = {
  mode: "supabase",
  async select(table, where) {
    const { data, error } = await applyWhere(sb().from(table).select("*") as never, where as never) as unknown as { data: unknown[]; error: { message: string } | null };
    check(error);
    return (data ?? []) as never;
  },
  async get(table, id) {
    const { data, error } = await sb().from(table).select("*").eq("id", id).maybeSingle();
    check(error);
    return (data ?? null) as never;
  },
  async insert(table, rows) {
    if (!rows.length) return;
    const { error } = await sb().from(table).insert(rows as never);
    check(error);
  },
  async update(table, id, patch) {
    const { error } = await sb().from(table).update(patch as never).eq("id", id);
    check(error);
  },
  async remove(table, where) {
    const { error } = await applyWhere(sb().from(table).delete() as never, where as never) as unknown as { error: { message: string } | null };
    check(error);
  },
};

export const supabaseStorage: ObjectStorage = {
  mode: "supabase",
  async createUploadSlot(path, mime) {
    const { data, error } = await sb().storage.from(PRIVATE_BUCKET).createSignedUploadUrl(path);
    check(error);
    return { url: data!.signedUrl, method: "PUT", headers: { "content-type": mime } };
  },
  async inspect(path) {
    const { data, error } = await sb().storage.from(PRIVATE_BUCKET).createSignedUrl(path, 60);
    if (error || !data) return null;
    const res = await fetch(data.signedUrl, { headers: { Range: "bytes=0-63" } });
    if (!res.ok) return null;
    const head = new Uint8Array(await res.arrayBuffer()).slice(0, 64);
    const range = res.headers.get("content-range");
    const size = range ? Number(range.split("/")[1]) : Number(res.headers.get("content-length") ?? head.byteLength);
    return { size, head };
  },
  async readPrivate(path) {
    const { data, error } = await sb().storage.from(PRIVATE_BUCKET).createSignedUrl(path, 300);
    return error || !data ? null : { url: data.signedUrl };
  },
  async publish(path) {
    const publicPath = `published/${path.split("/").pop()}`;
    const { data: file, error } = await sb().storage.from(PRIVATE_BUCKET).download(path);
    check(error);
    const up = await sb().storage.from(PUBLIC_BUCKET).upload(publicPath, file!, { upsert: true, contentType: file!.type });
    check(up.error);
    return publicPath;
  },
  async unpublish(publicPath) {
    const { error } = await sb().storage.from(PUBLIC_BUCKET).remove([publicPath]);
    check(error);
  },
  async readPublic(publicPath) {
    const { data } = sb().storage.from(PUBLIC_BUCKET).getPublicUrl(publicPath);
    return { url: data.publicUrl };
  },
};
