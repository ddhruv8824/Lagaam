import { beforeEach, describe, expect, it } from "vitest";
import { createUploads, submitReport, trackReport } from "@/lib/services/reports";
import { getBusProfile, listBusSummaries } from "@/lib/services/public";
import { ServiceError } from "@/lib/services/common";
import { db, storage, resetDemoDb, demoPutFile, validReport, JPEG, PNG } from "./helpers";

beforeEach(() => resetDemoDb(true));

describe("report submission", () => {
  it("creates a Pending Review report with a tracking ID and normalised registration", async () => {
    const res = await submitReport(db, storage, validReport(), "hash-a");
    expect(res.status).toBe("pending");
    expect(res.tracking_id).toMatch(/^LGM-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    const [r] = await db.select("reports", { tracking_id: res.tracking_id });
    expect(r.registration).toBe("RJ14PA1234");
    expect(r.status).toBe("pending");
    const vs = await db.select("report_violations", { report_id: r.id });
    expect(vs.map((v) => v.violation_code).sort()).toEqual(["dangerous_overtaking", "overspeeding"]);
    const track = await trackReport(db, res.tracking_id.toLowerCase());
    expect(track?.status).toBe("pending");
  });

  it("rejects invalid registration, missing consent, no violations and future dates", async () => {
    await expect(submitReport(db, storage, validReport({ registration: "HELLO" }), "h")).rejects.toThrow(/invalid_registration/);
    await expect(submitReport(db, storage, validReport({ consent: false }), "h")).rejects.toThrow(/consent_required/);
    await expect(submitReport(db, storage, validReport({ violations: [] }), "h")).rejects.toThrow(/select_violation/);
    await expect(submitReport(db, storage, validReport({ first_hand: false }), "h")).rejects.toThrow(/first_hand_required/);
    await expect(submitReport(db, storage, validReport({ incident_date: "2999-01-01" }), "h")).rejects.toThrow(/future_date/);
  });

  it("strips HTML from free text (XSS hygiene)", async () => {
    const res = await submitReport(db, storage, validReport({ description: "<script>alert(1)</script>Bus jumped the red signal at the main junction near the market." }), "h");
    const [r] = await db.select("reports", { tracking_id: res.tracking_id });
    expect(r.description).not.toContain("<script>");
  });

  it("blocks honeypot spam and repeat submissions from the same submitter", async () => {
    await expect(submitReport(db, storage, validReport({ website: "spam.example" }), "h")).rejects.toBeInstanceOf(ServiceError);
    await submitReport(db, storage, validReport(), "same");
    await expect(submitReport(db, storage, validReport(), "same")).rejects.toMatchObject({ code: "duplicate_submission" });
    // a different person can still report the same bus
    await expect(submitReport(db, storage, validReport(), "other")).resolves.toBeTruthy();
  });

  it("keeps unreviewed reports and reporter contact out of public data", async () => {
    await submitReport(db, storage, validReport(), "h");
    expect((await listBusSummaries(db)).total).toBe(0);
    const profile = await getBusProfile(db, "RJ14PA1234");
    expect(profile?.timeline).toHaveLength(0);
    expect(JSON.stringify(profile)).not.toContain("asha@example.org");
  });

  it("validates evidence: type, size, and real magic bytes", async () => {
    await expect(createUploads(db, storage, { files: [{ name: "a.exe", type: "application/x-msdownload", size: 10 }] })).rejects.toMatchObject({ code: "unsupported_type" });
    await expect(createUploads(db, storage, { files: [{ name: "big.jpg", type: "image/jpeg", size: 50 * 1024 * 1024 }] })).rejects.toMatchObject({ code: "file_too_large" });

    const [slot] = await createUploads(db, storage, { files: [{ name: "photo.jpg", type: "image/jpeg", size: JPEG.byteLength }] });
    const ev = await db.get("evidence", slot.id);
    // not uploaded yet
    await expect(submitReport(db, storage, validReport({ upload_ids: [slot.id] }), "h1")).rejects.toMatchObject({ code: "evidence_not_uploaded" });
    // PNG bytes declared as JPEG -> mismatch
    demoPutFile(ev!.storage_path, PNG, "image/jpeg");
    await expect(submitReport(db, storage, validReport({ upload_ids: [slot.id] }), "h2")).rejects.toMatchObject({ code: "evidence_type_mismatch" });
    demoPutFile(ev!.storage_path, JPEG, "image/jpeg");
    const ok = await submitReport(db, storage, validReport({ upload_ids: [slot.id] }), "h3");
    const [r] = await db.select("reports", { tracking_id: ok.tracking_id });
    const attached = await db.get("evidence", slot.id);
    expect(attached?.report_id).toBe(r.id);
    expect(attached?.is_public).toBe(false);
    expect(attached?.storage_path).not.toContain("photo");
  });
});
