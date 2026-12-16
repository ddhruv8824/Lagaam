import type { Db, ObjectStorage, TableName, Tables, Where } from "./db";
import { buildSeed } from "./seed";

type Store = { [K in TableName]: Tables[K][] };

interface DemoGlobal {
  __lagaamDemo?: { store: Store; files: Map<string, { bytes: Uint8Array; mime: string }>; seededAt: number };
}

function state() {
  const g = globalThis as DemoGlobal;
  if (!g.__lagaamDemo) {
    g.__lagaamDemo = { store: buildSeed(), files: new Map(), seededAt: Date.now() };
  }
  return g.__lagaamDemo;
}

/** Test helper: reset the in-memory demo database. */
export function resetDemoDb(empty = false) {
  const g = globalThis as DemoGlobal;
  g.__lagaamDemo = {
    store: empty ? (Object.fromEntries(Object.keys(buildSeed()).map((k) => [k, []])) as unknown as Store) : buildSeed(),
    files: new Map(),
    seededAt: Date.now(),
  };
}

function matches<T>(row: T, where?: Where<T>): boolean {
  if (!where) return true;
  return Object.entries(where).every(([k, v]) => {
    const value = (row as Record<string, unknown>)[k];
    return Array.isArray(v) ? v.includes(value) : value === v;
  });
}

const clone = <T,>(v: T): T => structuredClone(v);

export const demoDb: Db = {
  mode: "demo",
  async select(table, where) {
    return clone(state().store[table].filter((r) => matches(r, where as never))) as never;
  },
  async get(table, id) {
    const row = (state().store[table] as { id?: string }[]).find((r) => r.id === id);
    return (row ? clone(row) : null) as never;
  },
  async insert(table, rows) {
    (state().store[table] as unknown[]).push(...clone(rows));
  },
  async update(table, id, patch) {
    const row = (state().store[table] as { id?: string }[]).find((r) => r.id === id);
    if (row) Object.assign(row, clone(patch));
  },
  async remove(table, where) {
    const s = state().store;
    (s as Record<string, unknown[]>)[table] = s[table].filter((r) => !matches(r, where as never));
  },
};

export const demoStorage: ObjectStorage = {
  mode: "demo",
  async createUploadSlot(_path, mime, evidenceId) {
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    return { url: `${base}/api/uploads/${evidenceId}`, method: "PUT", headers: { "content-type": mime } };
  },
  async inspect(path) {
    const f = state().files.get(path);
    return f ? { size: f.bytes.byteLength, head: f.bytes.slice(0, 64) } : null;
  },
  async readPrivate(path) {
    const f = state().files.get(path);
    return f ? { bytes: f.bytes } : null;
  },
  async publish(path) {
    const f = state().files.get(path);
    const publicPath = `public/${path.split("/").pop()}`;
    if (f) state().files.set(publicPath, f);
    return publicPath;
  },
  async unpublish(publicPath) {
    state().files.delete(publicPath);
  },
  async readPublic(publicPath) {
    const f = state().files.get(publicPath);
    return f ? { bytes: f.bytes } : null;
  },
};

/** Demo-only: receive the raw upload body for a slot. */
export function demoPutFile(path: string, bytes: Uint8Array, mime: string) {
  state().files.set(path, { bytes, mime });
}
