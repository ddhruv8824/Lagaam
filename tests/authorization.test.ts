import { beforeEach, describe, expect, it } from "vitest";
import { signSession, verifySession, hasRole } from "@/lib/auth/session";
import { draftComplaint, listReportsForReview, moderateReport, updateBus, deleteAccident } from "@/lib/services/admin";
import { getPublicEvidence } from "@/lib/services/public";
import { rateLimit, resetRateLimits } from "@/lib/security/rate-limit";
import { db, resetDemoDb, admin, moderator } from "./helpers";

beforeEach(() => {
  resetDemoDb();
  resetRateLimits();
});

describe("sessions", () => {
  it("round-trips a signed session and rejects tampering", async () => {
    const token = await signSession({ sub: "u1", role: "moderator", label: "M" });
    expect((await verifySession(token))?.role).toBe("moderator");
    const [payload, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "u1", role: "admin", label: "M", exp: 9e9 })).toString("base64url");
    expect(await verifySession(`${forged}.${sig}`)).toBeNull();
    expect(await verifySession(`${payload}.AAAA`)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
  });

  it("rejects expired sessions and non-staff roles", async () => {
    expect(await verifySession(await signSession({ sub: "u", role: "admin", label: "A" }, -10))).toBeNull();
    expect(await verifySession(await signSession({ sub: "u", role: "citizen", label: "C" }))).toBeNull();
  });

  it("enforces the role hierarchy", () => {
    expect(hasRole(admin, "moderator")).toBe(true);
    expect(hasRole(moderator, "admin")).toBe(false);
    expect(hasRole(null, "moderator")).toBe(false);
  });
});

describe("service authorization", () => {
  it("requires authentication for moderation", async () => {
    await expect(listReportsForReview(db, null)).rejects.toMatchObject({ status: 401 });
    await expect(moderateReport(db, null, { report_id: "x", action: "approve" })).rejects.toMatchObject({ status: 401 });
  });

  it("restricts admin-only actions from moderators", async () => {
    const [bus] = await db.select("buses");
    await expect(updateBus(db, moderator, bus.id, { operator: "x" })).rejects.toMatchObject({ status: 403 });
    await expect(draftComplaint(db, moderator, bus.id)).rejects.toMatchObject({ status: 403 });
    await expect(deleteAccident(db, moderator, "x")).rejects.toMatchObject({ status: 403 });
    await expect(updateBus(db, admin, bus.id, { operator: "Renamed" })).resolves.toBeUndefined();
  });

  it("never serves unpublished evidence publicly", async () => {
    await db.insert("evidence", [{ id: "e1", report_id: "10000000-0000-4000-8000-000000000001", kind: "image", mime_type: "image/jpeg", size_bytes: 10, storage_path: "p/e1.jpg", public_path: null, is_public: false, redaction_confirmed: false, original_name: "a.jpg", created_at: new Date().toISOString() }]);
    expect(await getPublicEvidence(db, "e1")).toBeNull();
  });
});

describe("rate limiting", () => {
  it("limits public report submissions per client", () => {
    for (let i = 0; i < 5; i++) expect(rateLimit("report", "1.2.3.4").ok).toBe(true);
    const blocked = rateLimit("report", "1.2.3.4");
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(rateLimit("report", "5.6.7.8").ok).toBe(true);
  });
});
