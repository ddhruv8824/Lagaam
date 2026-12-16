import type { Db, ObjectStorage } from "../data/db";
import type { Session } from "../auth/session";
import { hasRole } from "../auth/session";
import type { Accident, AuthorityComplaint, Bus, Report, ReportStatus } from "../types";
import { accidentInputSchema, moderationSchema } from "../validation";
import { SITE } from "../config/site";
import { districtName } from "../config/districts";
import { violationName } from "../config/violations";
import { busTypeName } from "../config/bus-types";
import { formatRegistration } from "../registration";
import { formatDateTime } from "../time";
import { independentReviewedCount, pendingReportPriority, priorityScore } from "../scoring";
import { ServiceError, audit, loadReports } from "./common";

function assertRole(s: Session | null, role: "moderator" | "admin"): asserts s is Session {
  if (!s) throw new ServiceError(401, "unauthenticated");
  if (!hasRole(s, role)) throw new ServiceError(403, "forbidden");
}

/* ---------- Queue ---------- */

export async function listReportsForReview(db: Db, actor: Session | null, status: ReportStatus | "all" = "pending") {
  assertRole(actor, "moderator");
  const reports = await loadReports(db, status === "all" ? undefined : { status });
  return reports
    .map((r) => ({ ...r, priority: pendingReportPriority(r) }))
    .sort((a, b) => (status === "pending" ? b.priority - a.priority : 0) || b.created_at.localeCompare(a.created_at));
}

/** Same bus, incident within the duplicate window, not already the same group. */
export function findDuplicateCandidates(target: Report, all: Report[]): Report[] {
  const windowMs = SITE.duplicateWindowMinutes * 60_000;
  return all.filter(
    (r) =>
      r.id !== target.id &&
      r.bus_id === target.bus_id &&
      r.status !== "rejected" &&
      r.status !== "duplicate" &&
      Math.abs(new Date(r.incident_at).getTime() - new Date(target.incident_at).getTime()) <= windowMs,
  );
}

export async function getReportDetail(db: Db, actor: Session | null, id: string) {
  assertRole(actor, "moderator");
  const [report] = await loadReports(db, { id });
  if (!report) return null;
  const [busReports, evidence, bus] = await Promise.all([
    loadReports(db, { bus_id: report.bus_id }),
    db.select("evidence", { report_id: id }),
    db.get("buses", report.bus_id),
  ]);
  return {
    report,
    bus,
    evidence,
    duplicates: findDuplicateCandidates(report, busReports),
    busScore: priorityScore(busReports),
    busReviewed: independentReviewedCount(busReports),
  };
}

/* ---------- Moderation ---------- */

export async function moderateReport(db: Db, actor: Session | null, input: unknown) {
  assertRole(actor, "moderator");
  const parsed = moderationSchema.safeParse(input);
  if (!parsed.success) throw new ServiceError(400, "validation_failed");
  const { report_id, action, note, public_summary, duplicate_of } = parsed.data;
  const report = await db.get("reports", report_id);
  if (!report) throw new ServiceError(404, "not_found");
  const now = new Date().toISOString();
  const base = { reviewed_at: now, reviewed_by: actor.sub, moderator_note: note || null };

  switch (action) {
    case "approve":
      await db.update("reports", report_id, {
        ...base,
        status: "approved",
        public_summary: public_summary || report.public_summary || report.description.slice(0, 500),
      });
      break;
    case "reject":
      if (!note) throw new ServiceError(400, "note_required");
      await db.update("reports", report_id, { ...base, status: "rejected" });
      break;
    case "request_evidence":
      if (!note) throw new ServiceError(400, "note_required");
      await db.update("reports", report_id, { ...base, status: "needs_evidence" });
      break;
    case "merge_duplicate": {
      if (!duplicate_of || duplicate_of === report_id) throw new ServiceError(400, "duplicate_target_required");
      const target = await db.get("reports", duplicate_of);
      if (!target || target.bus_id !== report.bus_id) throw new ServiceError(400, "invalid_duplicate_target");
      await db.update("reports", report_id, {
        ...base,
        status: "duplicate",
        duplicate_of: target.id,
        incident_group: target.incident_group,
        moderator_note: note || `Merged into ${target.tracking_id}`,
      });
      // Re-point anything already merged into this report.
      const children = await db.select("reports", { incident_group: report.incident_group });
      for (const c of children) if (c.id !== report_id) await db.update("reports", c.id, { incident_group: target.incident_group });
      break;
    }
  }
  await audit(db, actor, action, "report", report_id, note || public_summary || duplicate_of || null);
  return { ok: true };
}

export async function setEvidencePublication(
  db: Db,
  storage: ObjectStorage,
  actor: Session | null,
  input: { evidence_id: string; publish: boolean; redaction_confirmed?: boolean },
) {
  assertRole(actor, "moderator");
  const ev = await db.get("evidence", input.evidence_id);
  if (!ev || !ev.report_id) throw new ServiceError(404, "not_found");
  if (input.publish) {
    if (!input.redaction_confirmed) throw new ServiceError(400, "redaction_confirmation_required");
    const report = await db.get("reports", ev.report_id);
    if (report?.status !== "approved") throw new ServiceError(400, "report_not_approved");
    const publicPath = await storage.publish(ev.storage_path);
    await db.update("evidence", ev.id, { is_public: true, redaction_confirmed: true, public_path: publicPath });
    await audit(db, actor, "publish_evidence", "evidence", ev.id, "Redaction confirmed by moderator");
  } else {
    if (ev.public_path) await storage.unpublish(ev.public_path);
    await db.update("evidence", ev.id, { is_public: false, public_path: null });
    await audit(db, actor, "unpublish_evidence", "evidence", ev.id);
  }
}

export async function getPrivateEvidence(db: Db, actor: Session | null, id: string) {
  assertRole(actor, "moderator");
  return db.get("evidence", id);
}

/* ---------- Buses ---------- */

export async function listBusesAdmin(db: Db, actor: Session | null) {
  assertRole(actor, "moderator");
  const [buses, reports] = await Promise.all([db.select("buses"), loadReports(db)]);
  return buses
    .map((b) => {
      const rs = reports.filter((r) => r.bus_id === b.id);
      return {
        ...b,
        total: rs.filter((r) => r.status !== "duplicate").length,
        reviewed: independentReviewedCount(rs),
        score: priorityScore(rs),
        pending: rs.filter((r) => r.status === "pending").length,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export async function updateBus(db: Db, actor: Session | null, id: string, patch: Partial<Pick<Bus, "operator" | "bus_type" | "official_ack_status" | "official_ack_note">>) {
  assertRole(actor, "admin");
  const bus = await db.get("buses", id);
  if (!bus) throw new ServiceError(404, "not_found");
  await db.update("buses", id, { ...patch, updated_at: new Date().toISOString() });
  await audit(db, actor, "update_bus", "bus", id, JSON.stringify(patch));
}

/* ---------- Escalation ---------- */

/** Buses with enough independent, evidence-supported, reviewed reports to warrant admin escalation review. */
export async function escalationCandidates(db: Db, actor: Session | null) {
  assertRole(actor, "moderator");
  const [buses, reports, evidence] = await Promise.all([db.select("buses"), loadReports(db), db.select("evidence")]);
  const withEvidence = new Set(evidence.map((e) => e.report_id));
  return buses
    .map((b) => {
      const approved = reports.filter((r) => r.bus_id === b.id && r.status === "approved");
      const evidenced = approved.filter((r) => withEvidence.has(r.id) || r.is_demo);
      return { bus: b, independent: independentReviewedCount(evidenced), score: priorityScore(approved) };
    })
    .filter((x) => x.independent >= SITE.escalationThreshold)
    .sort((a, b) => b.score - a.score);
}

export function buildComplaintText(bus: Bus, reports: Report[], evidenceCount: Map<string, number>, district: string): string {
  const lines = [
    `Subject: Citizen road-safety reports concerning bus ${formatRegistration(bus.registration)} — request for review`,
    "",
    `To: District Transport Officer / RTO, ${districtName(district)}`,
    "",
    "This summary is compiled by the LAGAAM citizen road-safety platform. The incidents below were reported by members of the public and reviewed by a LAGAAM moderator for completeness and plausibility. They are allegations, not findings, and are shared to request an official review.",
    "",
    `Registration number: ${formatRegistration(bus.registration)}`,
    `Bus type: ${busTypeName(bus.bus_type)}`,
    `Operator (as reported): ${bus.operator ?? "Not known"}`,
    `District(s): ${bus.districts.map((d) => districtName(d)).join(", ")}`,
    `Independent reviewed incidents: ${independentReviewedCount(reports)}`,
    "",
    "Incident summaries:",
  ];
  reports
    .sort((a, b) => a.incident_at.localeCompare(b.incident_at))
    .forEach((r, i) => {
      lines.push(
        "",
        `${i + 1}. Reference ${r.tracking_id}`,
        `   Date/time (IST): ${formatDateTime(r.incident_at)}`,
        `   Location: ${r.location}, ${districtName(r.district)}`,
        `   Categories: ${r.violations.map((v) => violationName(v)).join(", ")}`,
        `   Summary: ${r.public_summary ?? r.description}`,
        `   Supporting evidence files: ${evidenceCount.get(r.id) ?? 0} (available to the authority on request)`,
      );
    });
  lines.push(
    "",
    "Reporter contact details are held privately by LAGAAM and will be shared only with the reporter's consent and on a lawful request.",
    "",
    "Regards,",
    "LAGAAM moderation team",
  );
  return lines.join("\n");
}

export async function draftComplaint(db: Db, actor: Session | null, busId: string) {
  assertRole(actor, "admin");
  const bus = await db.get("buses", busId);
  if (!bus) throw new ServiceError(404, "not_found");
  const reports = (await loadReports(db, { bus_id: busId })).filter((r) => r.status === "approved");
  if (!reports.length) throw new ServiceError(400, "no_reviewed_reports");
  // One report per incident group
  const seen = new Set<string>();
  const unique = reports.filter((r) => (seen.has(r.incident_group) ? false : (seen.add(r.incident_group), true)));
  const evidence = await db.select("evidence");
  const counts = new Map<string, number>();
  evidence.forEach((e) => e.report_id && counts.set(e.report_id, (counts.get(e.report_id) ?? 0) + 1));
  const districtTally = new Map<string, number>();
  unique.forEach((r) => districtTally.set(r.district, (districtTally.get(r.district) ?? 0) + 1));
  const district = [...districtTally.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const complaint: AuthorityComplaint = {
    id: crypto.randomUUID(),
    bus_id: busId,
    district,
    body: buildComplaintText(bus, unique, counts, district),
    report_ids: unique.map((r) => r.id),
    status: "draft",
    recipient_email: null,
    recipient_verified: false,
    sharing_basis: null,
    created_by: actor.sub,
    approved_by: null,
    created_at: new Date().toISOString(),
  };
  await db.insert("authority_complaints", [complaint]);
  await audit(db, actor, "draft_complaint", "complaint", complaint.id, bus.registration);
  return complaint;
}

export async function approveComplaint(db: Db, actor: Session | null, input: { id: string; recipient_email: string; recipient_verified: boolean; sharing_basis: string }) {
  assertRole(actor, "admin");
  const c = await db.get("authority_complaints", input.id);
  if (!c) throw new ServiceError(404, "not_found");
  if (!input.recipient_verified || !/^\S+@\S+\.\S+$/.test(input.recipient_email)) throw new ServiceError(400, "verified_recipient_required");
  if ((input.sharing_basis ?? "").trim().length < 10) throw new ServiceError(400, "sharing_basis_required");
  await db.update("authority_complaints", c.id, {
    status: "approved",
    recipient_email: input.recipient_email,
    recipient_verified: true,
    sharing_basis: input.sharing_basis.trim(),
    approved_by: actor.sub,
  });
  await audit(db, actor, "approve_complaint", "complaint", c.id, input.recipient_email);
}

/* ---------- Accidents ---------- */

export async function upsertAccident(db: Db, actor: Session | null, input: unknown) {
  assertRole(actor, "moderator");
  const parsed = accidentInputSchema.safeParse(input);
  if (!parsed.success) throw new ServiceError(400, "validation_failed", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  const v = parsed.data;
  const occurred = new Date(v.occurred_at.length === 16 ? `${v.occurred_at}:00+05:30` : v.occurred_at).toISOString();

  // Grouping: an existing accident with the same district within 12h is treated as the same incident;
  // the new article is attached as an additional source rather than a new record.
  const existing = v.id
    ? await db.get("accidents", v.id)
    : (await db.select("accidents", { district: v.district })).find(
        (a) => Math.abs(new Date(a.occurred_at).getTime() - new Date(occurred).getTime()) < 12 * 3600_000 && a.incident_type === v.incident_type,
      ) ?? null;

  const sourceId = crypto.randomUUID();
  const sources = existing ? await db.select("accident_sources", { accident_id: existing.id }) : [];
  const sourceExists = sources.find((s) => s.url === v.source_url);
  const effectiveSourceId = sourceExists?.id ?? sourceId;
  const hasCasualties = v.casualties_from_source && (v.deaths !== null || v.injuries !== null);

  let accidentId: string;
  let grouped = false;
  if (existing) {
    accidentId = existing.id;
    grouped = !v.id;
    const patch: Partial<Accident> = v.id
      ? { title: v.title, incident_type: v.incident_type, district: v.district, location: v.location, occurred_at: occurred, description: v.description, verification: v.verification }
      : { verification: rankVerification(existing.verification, v.verification) };
    if (hasCasualties) Object.assign(patch, { deaths: v.deaths, injuries: v.injuries, casualties_source_id: effectiveSourceId });
    await db.update("accidents", accidentId, patch);
    await audit(db, actor, "update_accident", "accident", accidentId, grouped ? `Grouped source ${v.source_url}` : null);
  } else {
    accidentId = crypto.randomUUID();
    await db.insert("accidents", [
      {
        id: accidentId,
        title: v.title,
        incident_type: v.incident_type,
        district: v.district,
        location: v.location,
        occurred_at: occurred,
        description: v.description,
        verification: v.verification,
        deaths: hasCasualties ? v.deaths : null,
        injuries: hasCasualties ? v.injuries : null,
        casualties_source_id: hasCasualties ? effectiveSourceId : null,
        bus_id: null,
        is_demo: false,
        created_at: new Date().toISOString(),
      },
    ]);
    await audit(db, actor, "create_accident", "accident", accidentId, v.source_url);
  }
  if (!sourceExists) {
    await db.insert("accident_sources", [
      { id: sourceId, accident_id: accidentId, url: v.source_url, publisher: v.source_publisher, title: v.source_title, published_at: null, is_official: v.source_is_official },
    ]);
  }
  return { id: accidentId, grouped };
}

function rankVerification(a: Accident["verification"], b: Accident["verification"]): Accident["verification"] {
  const order = ["disputed", "unverified", "source_verified", "officially_confirmed"];
  return order.indexOf(b) > order.indexOf(a) ? b : a;
}

export async function deleteAccident(db: Db, actor: Session | null, id: string) {
  assertRole(actor, "admin");
  await db.remove("accident_sources", { accident_id: id });
  await db.remove("accidents", { id });
  await audit(db, actor, "delete_accident", "accident", id);
}

/* ---------- Corrections ---------- */

export async function resolveCorrection(db: Db, actor: Session | null, id: string, status: "resolved" | "rejected", note: string) {
  assertRole(actor, "moderator");
  if (!note || note.trim().length < 3) throw new ServiceError(400, "note_required");
  await db.update("correction_requests", id, { status, resolution_note: note.trim() });
  await audit(db, actor, "resolve_correction", "correction", id, `${status}: ${note}`);
}

/* ---------- Good deeds ---------- */

export async function moderateGoodDeed(db: Db, actor: Session | null, id: string, status: "approved" | "rejected", note?: string) {
  assertRole(actor, "moderator");
  const row = await db.get("good_deeds", id);
  if (!row) throw new ServiceError(404, "not_found");
  const patch: { status: "approved" | "rejected"; note?: string } = { status };
  // Moderators may edit the public text (e.g. to strip personal details) before approving.
  const edited = note?.trim();
  if (edited) {
    if (edited.length < 10 || edited.length > 600) throw new ServiceError(400, "note_length");
    patch.note = edited;
  }
  await db.update("good_deeds", id, patch);
  await audit(db, actor, "moderate_good_deed", "good_deed", id, status);
}

/* ---------- Overview ---------- */

export async function adminOverview(db: Db, actor: Session | null) {
  assertRole(actor, "moderator");
  const [reports, corrections, logs, complaints] = await Promise.all([
    db.select("reports"),
    db.select("correction_requests", { status: "open" }),
    db.select("moderation_logs"),
    db.select("authority_complaints"),
  ]);
  const by = (s: ReportStatus) => reports.filter((r) => r.status === s).length;
  return {
    pending: by("pending"),
    needsEvidence: by("needs_evidence"),
    approved: by("approved"),
    rejected: by("rejected"),
    duplicates: by("duplicate"),
    openCorrections: corrections.length,
    complaints: complaints.length,
    recentLogs: logs.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50),
  };
}
