import { beforeEach, describe, expect, it } from "vitest";
import { db, storage, resetDemoDb, validReport, moderator } from "./helpers";
import { submitGoodDeed, submitReport } from "@/lib/services/reports";
import { moderateGoodDeed, moderateReport } from "@/lib/services/admin";
import { getHomeData } from "@/lib/services/home";
import { getBusProfile } from "@/lib/services/public";

const deed = (o: Record<string, unknown> = {}) => ({
  registration: "RJ 14 PA 7777",
  operator: "",
  district: "JAI",
  location: "Sindhi Camp bus stand",
  deeds: ["helped_elderly", "polite_crew"],
  note: "The conductor helped an elderly lady down the steps and carried her bag.",
  reporter_name: "Meera Test",
  reporter_contact: "meera@example.org",
  consent: true,
  website: "",
  ...o,
});

describe("good deeds", () => {
  beforeEach(() => resetDemoDb(true));

  it("stores a pending good deed and hides it until approved", async () => {
    const { id, status } = await submitGoodDeed(db, deed(), "hash-1");
    expect(status).toBe("pending");
    let home = await getHomeData(db);
    expect(home.good.items).toHaveLength(0);

    await moderateGoodDeed(db, moderator, id, "approved", "The conductor helped an elderly passenger with her bag.");
    home = await getHomeData(db);
    expect(home.good.items).toHaveLength(1);
    expect(home.good.items[0].note).toBe("The conductor helped an elderly passenger with her bag.");
    // private fields never reach the public shape
    expect(JSON.stringify(home.good)).not.toContain("meera@example.org");
    expect(home.good.items[0].reporter_label).toBe("Meera");
    const logs = await db.select("moderation_logs", { entity_id: id });
    expect(logs[0].action).toBe("moderate_good_deed");
  });

  it("rejects invalid input, honeypot and same-day duplicates", async () => {
    await expect(submitGoodDeed(db, deed({ deeds: [] }), "h")).rejects.toThrow(/select_deed/);
    await expect(submitGoodDeed(db, deed({ consent: false }), "h")).rejects.toThrow(/consent_required/);
    await expect(submitGoodDeed(db, deed({ website: "spam" }), "h")).rejects.toThrow();
    await submitGoodDeed(db, deed(), "h2");
    await expect(submitGoodDeed(db, deed(), "h2")).rejects.toThrow(/already/);
  });

  it("requires a moderator to moderate", async () => {
    const { id } = await submitGoodDeed(db, deed(), "h3");
    await expect(moderateGoodDeed(db, null, id, "approved")).rejects.toThrow();
  });
});

describe("report involvement fields", () => {
  beforeEach(() => resetDemoDb(true));

  it("defaults and stores involvement / complaint_filed, published only after approval", async () => {
    const def = await submitReport(db, storage, validReport(), "x1");
    const [row] = await db.select("reports", { tracking_id: def.tracking_id });
    expect(row.involvement).toBe("witness");
    expect(row.complaint_filed).toBe("unknown");

    const r = await submitReport(db, storage, validReport({ registration: "RJ 14 PA 4321", involvement: "affected", complaint_filed: "police" }), "x2");
    const [stored] = await db.select("reports", { tracking_id: r.tracking_id });
    expect(stored.involvement).toBe("affected");
    expect((await getHomeData(db)).latest).toHaveLength(0);

    await moderateReport(db, moderator, { report_id: stored.id, action: "approve", public_summary: "Bus overtook on a blind curve." });
    const home = await getHomeData(db);
    expect(home.latest[0].involvement).toBe("affected");
    expect(home.latest[0].complaint_filed).toBe("police");
    expect(JSON.stringify(home)).not.toContain("asha@example.org");
    const profile = await getBusProfile(db, "RJ14PA4321");
    expect(profile?.timeline[0].complaint_filed).toBe("police");
  });

  it("rejects unknown involvement values", async () => {
    await expect(submitReport(db, storage, validReport({ involvement: "bystander" }), "x3")).rejects.toThrow();
  });
});

describe("home data on the demo seed", () => {
  beforeEach(() => resetDemoDb());

  it("ranks only reviewed buses and builds escalation chips", async () => {
    const home = await getHomeData(db);
    expect(home.hasDemoData).toBe(true);
    expect(home.adda.length).toBeGreaterThan(0);
    expect(home.adda.length).toBeLessThanOrEqual(7);
    expect(home.adda.every((b) => b.reviewed > 0)).toBe(true);
    const kinds = new Set(home.adda.map((b) => b.escalation.kind));
    expect(kinds.has("sent")).toBe(true);
    expect(kinds.has("draft")).toBe(true);
    expect(home.card.complaintsSent).toBe(2);
    expect(home.good.items.length).toBeGreaterThan(0);
    expect(home.good.top?.registration).toBe("RJ00DM1010");
  });
});
