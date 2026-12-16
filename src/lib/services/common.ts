import type { Db, ReportRow, Where } from "../data/db";
import type { ModerationAction, Report } from "../types";
import type { ViolationCode } from "../config/violations";
import type { Session } from "../auth/session";

export class ServiceError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}

export async function loadReports(db: Db, where?: Where<ReportRow>): Promise<Report[]> {
  const [rows, rv] = await Promise.all([db.select("reports", where), db.select("report_violations")]);
  const byReport = new Map<string, ViolationCode[]>();
  for (const v of rv) {
    const list = byReport.get(v.report_id) ?? [];
    list.push(v.violation_code);
    byReport.set(v.report_id, list);
  }
  return rows.map((r) => ({ ...r, violations: byReport.get(r.id) ?? [] }));
}

export async function audit(db: Db, actor: Session, action: ModerationAction, entity: string, entityId: string, note?: string | null) {
  await db.insert("moderation_logs", [
    {
      id: crypto.randomUUID(),
      actor_id: actor.sub,
      actor_label: actor.label,
      action,
      entity,
      entity_id: entityId,
      note: note || null,
      created_at: new Date().toISOString(),
    },
  ]);
}
