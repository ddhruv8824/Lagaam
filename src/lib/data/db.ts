import type {
  Accident,
  AccidentSource,
  AuthorityComplaint,
  Bus,
  CorrectionRequest,
  Evidence,
  GoodDeed,
  ModerationLog,
  Report,
  ReportViolation,
  User,
} from "../types";

/** Stored report row: violations live in report_violations. */
export type ReportRow = Omit<Report, "violations">;

export interface Tables {
  users: User;
  buses: Bus;
  reports: ReportRow;
  report_violations: ReportViolation;
  evidence: Evidence;
  accidents: Accident;
  accident_sources: AccidentSource;
  authority_complaints: AuthorityComplaint;
  correction_requests: CorrectionRequest;
  moderation_logs: ModerationLog;
  good_deeds: GoodDeed;
}

export type TableName = keyof Tables;
export type Where<T> = Partial<{ [K in keyof T]: T[K] | T[K][] }>;

/**
 * Minimal table gateway. Business rules live in services/, so demo (in-memory)
 * and live (Supabase/Postgres) modes behave identically.
 */
export interface Db {
  readonly mode: "demo" | "supabase";
  select<T extends TableName>(table: T, where?: Where<Tables[T]>): Promise<Tables[T][]>;
  get<T extends TableName>(table: T, id: string): Promise<Tables[T] | null>;
  insert<T extends TableName>(table: T, rows: Tables[T][]): Promise<void>;
  update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>): Promise<void>;
  remove<T extends TableName>(table: T, where: Where<Tables[T]>): Promise<void>;
}

export interface UploadSlot {
  url: string;
  method: "PUT";
  headers: Record<string, string>;
}

export interface ObjectStorage {
  readonly mode: "demo" | "supabase";
  /** Create a one-time upload target in the PRIVATE bucket. */
  createUploadSlot(path: string, mime: string, evidenceId: string): Promise<UploadSlot>;
  /** First bytes + size of a private object, or null if missing. */
  inspect(path: string): Promise<{ size: number; head: Uint8Array } | null>;
  /** Short-lived URL (or inline bytes in demo) for authorised viewing. */
  readPrivate(path: string): Promise<{ bytes?: Uint8Array; url?: string } | null>;
  /** Copy a moderated object to the PUBLIC bucket and return its public path. */
  publish(path: string): Promise<string>;
  unpublish(publicPath: string): Promise<void>;
  readPublic(publicPath: string): Promise<{ bytes?: Uint8Array; url?: string } | null>;
}
