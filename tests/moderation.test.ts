import { beforeEach, describe, expect, it } from "vitest";
import { submitReport, createUploads } from "@/lib/services/reports";
import { approveComplaint, draftComplaint, getReportDetail, moderateReport, setEvidencePublication, upsertAccident } from "@/lib/services/admin";
import { getBusProfile, getPublicEvidence, listAccidents, listBusSummaries } from "@/lib/services/public";
import { loadReports } from "@/lib/services/common";
import { priorityScore } from "@/lib/scoring";
import { db, storage, resetDemoDb, demoPutFile, validReport, moderator, admin, JPEG } from "./helpers";

beforeEach(() => resetDemoDb(true));

async function idOf(tracking: string) {
  const [r] = await db.select("reports", { tracking_id: tracking });
  return r.id;
}

describe("moderation", () => {
  it("approval publishes a sanitised summary and logs the action", async () => {
    const { tracking_id } = await submitReport(db, storage, validReport(), "a");
    const id = await idOf(tracking_id);
    await moderateReport(db, moderator, { report_id: id, action: "approve", public_summary: "Dangerous overtaking on a blind curve." });
    const list = await listBusSummaries(db);
    expect(list.total).toBe(1);
    expect(list.items[0].reviewed_reports).toBe(1);
    const profile = await getBusProfile(db, "RJ14PA1234");
    expect(profile?.timeline[0].summary).toBe("Dangerous overtaking on a blind curve.");
    expect(profile?.timeline[0].reporter_label).toBe(""); // identity hidden
    const logs = await db.select("moderation_logs", { entity_id: id });
    expect(logs.map((l) => l.action)).toEqual(["approve"]);
    expect(logs[0].actor_id).toBe("demo-moderator");
  });

  it("reject and request-evidence require a note visible to the reporter", async () => {
    const { tracking_id } = await submitReport(db, storage, validReport(), "a");
    const id = await idOf(tracking_id);
    await expect(moderateReport(db, moderator, { report_id: id, action: "reject" })).rejects.toMatchObject({ code: "note_required" });
    await moderateReport(db, moderator, { report_id: id, action: "request_evidence", note: "Please add a photo." });
    expect((await db.get("reports", id))?.status).toBe("needs_evidence");
    await moderateReport(db, moderator, { report_id: id, action: "reject", note: "Insufficient detail." });
    expect((await db.get("reports", id))?.status).toBe("rejected");
  });

  it("merging duplicates means one incident counts once in the score", async () => {
    const a = await submitReport(db, storage, validReport(), "p1");
    const b = await submitReport(db, storage, validReport({ reporter_contact: "b@example.org" }), "p2");
    const [ida, idb] = [await idOf(a.tracking_id), await idOf(b.tracking_id)];

    const detail = await getReportDetail(db, moderator, idb);
    expect(detail?.duplicates.map((d) => d.id)).toContain(ida);

    await moderateReport(db, moderator, { report_id: ida, action: "approve" });
    const before = priorityScore(await loadReports(db));
    await moderateReport(db, moderator, { report_id: idb, action: "merge_duplicate", duplicate_of: ida });
    // even if the merged report were approved later, it shares the incident group
    await moderateReport(db, moderator, { report_id: idb, action: "approve" });
    const after = priorityScore(await loadReports(db));
    expect(after).toBe(before);
    expect((await listBusSummaries(db)).items[0].reviewed_reports).toBe(1);
  });

  it("evidence is published only after approval and redaction confirmation", async () => {
    const [slot] = await createUploads(db, storage, { files: [{ name: "x.jpg", type: "image/jpeg", size: JPEG.byteLength }] });
    demoPutFile((await db.get("evidence", slot.id))!.storage_path, JPEG, "image/jpeg");
    const { tracking_id } = await submitReport(db, storage, validReport({ upload_ids: [slot.id] }), "e");
    const id = await idOf(tracking_id);
    await expect(setEvidencePublication(db, storage, moderator, { evidence_id: slot.id, publish: true, redaction_confirmed: true })).rejects.toMatchObject({ code: "report_not_approved" });
    await moderateReport(db, moderator, { report_id: id, action: "approve" });
    await expect(setEvidencePublication(db, storage, moderator, { evidence_id: slot.id, publish: true })).rejects.toMatchObject({ code: "redaction_confirmation_required" });
    await setEvidencePublication(db, storage, moderator, { evidence_id: slot.id, publish: true, redaction_confirmed: true });
    expect(await getPublicEvidence(db, slot.id)).not.toBeNull();
    await setEvidencePublication(db, storage, moderator, { evidence_id: slot.id, publish: false });
    expect(await getPublicEvidence(db, slot.id)).toBeNull();
  });

  it("complaints need reviewed reports, a verified recipient and a sharing basis", async () => {
    const { tracking_id } = await submitReport(db, storage, validReport(), "c");
    const [bus] = await db.select("buses");
    await expect(draftComplaint(db, admin, bus.id)).rejects.toMatchObject({ code: "no_reviewed_reports" });
    await moderateReport(db, moderator, { report_id: await idOf(tracking_id), action: "approve" });
    const c = await draftComplaint(db, admin, bus.id);
    expect(c.body).toContain("RJ 14 PA 1234");
    expect(c.body).toContain(tracking_id);
    expect(c.body).not.toContain("asha@example.org");
    expect(c.status).toBe("draft");
    await expect(approveComplaint(db, admin, { id: c.id, recipient_email: "dto@example.gov.in", recipient_verified: false, sharing_basis: "Consent obtained" })).rejects.toMatchObject({ code: "verified_recipient_required" });
    await approveComplaint(db, admin, { id: c.id, recipient_email: "dto@example.gov.in", recipient_verified: true, sharing_basis: "Reporter consent obtained at submission." });
    expect((await db.get("authority_complaints", c.id))?.status).toBe("approved");
  });

  it("groups multiple news sources about one accident and hides unsourced casualties", async () => {
    const base = { title: "Bus collision on highway", incident_type: "accident", district: "JAI", location: "NH-48", occurred_at: "2026-12-10T10:00", description: "Collision reported by local media.", verification: "unverified", source_publisher: "Outlet A", source_title: "Report A", deaths: 2, injuries: 5, casualties_from_source: false };
    const first = await upsertAccident(db, moderator, { ...base, source_url: "https://example.org/a" });
    const second = await upsertAccident(db, moderator, { ...base, occurred_at: "2026-12-10T13:00", source_url: "https://example.org/b", source_publisher: "Outlet B", verification: "source_verified" });
    expect(second.grouped).toBe(true);
    expect(second.id).toBe(first.id);
    const [a] = await listAccidents(db);
    expect(a.sources).toHaveLength(2);
    expect(a.verification).toBe("source_verified");
    expect(a.casualties).toBeNull();
  });
});
