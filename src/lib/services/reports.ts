import type { Db, ObjectStorage } from "../data/db";
import type { Bus, CorrectionRequest, Evidence, GoodDeed, TrackStatus } from "../types";
import { SITE } from "../config/site";
import { correctionSchema, goodDeedSchema, reportSubmissionSchema, uploadRequestSchema } from "../validation";
import { kindForMime, maxBytesFor, mimeCompatible, sniffMime } from "../security/file-type";
import { generateTrackingId } from "../utils";
import { istToIso } from "../time";
import { isDemoRegistration } from "../registration";
import { ServiceError, loadReports } from "./common";

/* ---------- Evidence upload slots ---------- */

export async function createUploads(db: Db, storage: ObjectStorage, input: unknown) {
  const parsed = uploadRequestSchema.safeParse(input);
  if (!parsed.success) throw new ServiceError(400, "invalid_upload_request");
  const demo = storage.mode === "demo";
  const slots = [];
  for (const f of parsed.data.files) {
    const kind = kindForMime(f.type);
    if (!kind) throw new ServiceError(415, "unsupported_type", `${f.name}: unsupported file type`);
    if (f.size > maxBytesFor(f.type, demo)) throw new ServiceError(413, "file_too_large", `${f.name}: file too large`);
    const id = crypto.randomUUID();
    const ext = f.type.split("/")[1].replace("quicktime", "mov").replace("jpeg", "jpg");
    // Path never includes the user's filename.
    const path = `pending/${new Date().toISOString().slice(0, 10)}/${id}.${ext}`;
    const row: Evidence = {
      id,
      report_id: null,
      kind,
      mime_type: f.type,
      size_bytes: f.size,
      storage_path: path,
      public_path: null,
      is_public: false,
      redaction_confirmed: false,
      original_name: f.name.replace(/[^\w.\- ]/g, "_").slice(0, 120),
      created_at: new Date().toISOString(),
    };
    await db.insert("evidence", [row]);
    slots.push({ id, name: f.name, ...(await storage.createUploadSlot(path, f.type, id)) });
  }
  return slots;
}

/* ---------- Report submission ---------- */

export async function submitReport(db: Db, storage: ObjectStorage, input: unknown, submitter: string) {
  const parsed = reportSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    throw new ServiceError(400, "validation_failed", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  const v = parsed.data;
  if (v.website) throw new ServiceError(400, "spam_detected");

  const now = new Date();
  const incidentAt = istToIso(v.incident_date, v.incident_time);

  // Spam: same submitter, same bus, within 24h → refuse repeat submission.
  const recent = await db.select("reports", { registration: v.registration, submitter_hash: submitter });
  if (recent.some((r) => now.getTime() - new Date(r.created_at).getTime() < 24 * 3600_000)) {
    throw new ServiceError(409, "duplicate_submission", "You have already reported this bus in the last 24 hours.");
  }

  // Evidence must be pending uploads that actually exist and match their declared type.
  const evidence: Evidence[] = [];
  for (const id of v.upload_ids) {
    const ev = await db.get("evidence", id);
    if (!ev || ev.report_id) throw new ServiceError(400, "invalid_evidence");
    const obj = await storage.inspect(ev.storage_path);
    if (!obj) throw new ServiceError(400, "evidence_not_uploaded");
    if (!mimeCompatible(ev.mime_type, sniffMime(obj.head))) throw new ServiceError(415, "evidence_type_mismatch");
    if (obj.size > maxBytesFor(ev.mime_type, storage.mode === "demo")) throw new ServiceError(413, "file_too_large");
    evidence.push(ev);
  }

  // Upsert bus
  let [bus] = await db.select("buses", { registration: v.registration });
  if (!bus) {
    bus = {
      id: crypto.randomUUID(),
      registration: v.registration,
      operator: v.operator || null,
      bus_type: v.bus_type,
      districts: [v.district],
      is_demo: isDemoRegistration(v.registration),
      official_ack_status: "none",
      official_ack_note: null,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    } satisfies Bus;
    await db.insert("buses", [bus]);
  } else if (!bus.districts.includes(v.district)) {
    await db.update("buses", bus.id, { districts: [...bus.districts, v.district], updated_at: now.toISOString() });
  }

  // Same submitter, same bus, close in time → same incident group (cannot inflate score).
  const id = crypto.randomUUID();
  const prior = await db.select("reports", { bus_id: bus.id, submitter_hash: submitter });
  const sameIncident = prior.find(
    (r) => Math.abs(new Date(r.incident_at).getTime() - new Date(incidentAt).getTime()) < SITE.duplicateWindowMinutes * 60_000,
  );

  let tracking_id = generateTrackingId();
  while ((await db.select("reports", { tracking_id })).length) tracking_id = generateTrackingId();

  await db.insert("reports", [
    {
      id,
      tracking_id,
      bus_id: bus.id,
      registration: v.registration,
      operator_text: v.operator || null,
      bus_type: v.bus_type,
      district: v.district,
      location: v.location,
      incident_at: incidentAt,
      description: v.description,
      first_hand: true,
      involvement: v.involvement,
      complaint_filed: v.complaint_filed,
      status: "pending",
      duplicate_of: null,
      incident_group: sameIncident?.incident_group ?? id,
      reporter_name: v.reporter_name,
      reporter_contact: v.reporter_contact,
      hide_identity: v.hide_identity,
      consent: true,
      submitter_hash: submitter,
      moderator_note: null,
      public_summary: null,
      is_demo: false,
      created_at: now.toISOString(),
      reviewed_at: null,
      reviewed_by: null,
    },
  ]);
  await db.insert(
    "report_violations",
    [...new Set(v.violations)].map((code) => ({ report_id: id, violation_code: code })),
  );
  for (const ev of evidence) await db.update("evidence", ev.id, { report_id: id });

  return { tracking_id, status: "pending" as const };
}

/* ---------- Tracking ---------- */

export async function trackReport(db: Db, trackingId: string): Promise<TrackStatus | null> {
  const [r] = await loadReports(db, { tracking_id: trackingId.trim().toUpperCase() });
  if (!r) return null;
  const publicNote =
    r.status === "needs_evidence" || r.status === "rejected" || r.status === "duplicate" ? r.moderator_note : null;
  return {
    tracking_id: r.tracking_id,
    status: r.status,
    registration: r.registration,
    created_at: r.created_at,
    reviewed_at: r.reviewed_at,
    public_note: publicNote,
  };
}

/* ---------- Corrections / removal requests ---------- */

export async function createCorrection(db: Db, input: unknown) {
  const parsed = correctionSchema.safeParse(input);
  if (!parsed.success) throw new ServiceError(400, "validation_failed", parsed.error.issues.map((i) => i.message).join("; "));
  const v = parsed.data;
  if (v.website) throw new ServiceError(400, "spam_detected");
  let busId: string | null = null;
  if (v.registration) {
    const [bus] = await db.select("buses", { registration: v.registration });
    busId = bus?.id ?? null;
  }
  const row: CorrectionRequest = {
    id: crypto.randomUUID(),
    bus_id: busId,
    report_tracking_id: v.report_tracking_id || null,
    kind: v.kind,
    requester_name: v.requester_name,
    requester_contact: v.requester_contact,
    message: v.message,
    status: "open",
    resolution_note: null,
    created_at: new Date().toISOString(),
  };
  await db.insert("correction_requests", [row]);
  return { id: row.id };
}

/* ---------- Good deeds ---------- */

export async function submitGoodDeed(db: Db, input: unknown, submitter: string) {
  const parsed = goodDeedSchema.safeParse(input);
  if (!parsed.success) {
    throw new ServiceError(400, "validation_failed", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  const v = parsed.data;
  if (v.website) throw new ServiceError(400, "spam_detected");
  const now = new Date().toISOString();
  const recent = await db.select("good_deeds", { registration: v.registration, submitter_hash: submitter });
  if (recent.some((r) => Date.now() - new Date(r.created_at).getTime() < 24 * 3600_000)) {
    throw new ServiceError(409, "duplicate_submission", "You have already shared a good deed for this bus today.");
  }
  let [bus] = await db.select("buses", { registration: v.registration });
  if (!bus) {
    bus = {
      id: crypto.randomUUID(),
      registration: v.registration,
      operator: v.operator || null,
      bus_type: "other",
      districts: [v.district],
      is_demo: isDemoRegistration(v.registration),
      official_ack_status: "none",
      official_ack_note: null,
      created_at: now,
      updated_at: now,
    } satisfies Bus;
    await db.insert("buses", [bus]);
  }
  const row: GoodDeed = {
    id: crypto.randomUUID(),
    bus_id: bus.id,
    registration: v.registration,
    operator: v.operator || bus.operator,
    district: v.district,
    location: v.location,
    deeds: [...new Set(v.deeds)],
    note: v.note,
    reporter_name: v.reporter_name,
    reporter_contact: v.reporter_contact,
    submitter_hash: submitter,
    status: "pending",
    is_demo: false,
    created_at: now,
  };
  await db.insert("good_deeds", [row]);
  return { id: row.id, status: "pending" as const };
}
