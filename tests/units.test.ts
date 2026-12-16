import { describe, expect, it } from "vitest";
import { formatRegistration, isValidRegistration, normalizeRegistration } from "@/lib/registration";
import { priorityScore } from "@/lib/scoring";
import { sniffMime } from "@/lib/security/file-type";
import { buildSeed } from "@/lib/data/seed";
import { JPEG, PNG } from "./helpers";

describe("registration", () => {
  it("normalises and validates Indian plates", () => {
    expect(normalizeRegistration(" rj-14 pa 1234 ")).toBe("RJ14PA1234");
    expect(isValidRegistration("RJ 14 PA 1234")).toBe(true);
    expect(isValidRegistration("22 BH 1234 AA")).toBe(true);
    expect(isValidRegistration("RJ14")).toBe(false);
    expect(formatRegistration("rj1pb0012")).toBe("RJ 01 PB 0012");
  });
});

describe("scoring", () => {
  it("counts only approved reports, once per incident group", () => {
    const score = priorityScore([
      { status: "approved", incident_group: "g1", violations: ["overspeeding"] },
      { status: "approved", incident_group: "g1", violations: ["overspeeding", "accident"] },
      { status: "pending", incident_group: "g2", violations: ["reckless"] },
      { status: "approved", incident_group: "g3", violations: ["unsafe_stopping"] },
    ]);
    expect(score).toBe(4 + 8 + 2);
  });
});

describe("file sniffing", () => {
  it("detects real types from magic bytes", () => {
    expect(sniffMime(JPEG)).toBe("image/jpeg");
    expect(sniffMime(PNG)).toBe("image/png");
    expect(sniffMime(new TextEncoder().encode("<html><script>"))).toBeNull();
  });
});

describe("seed data", () => {
  it("uses only fictional, labelled identifiers", () => {
    const s = buildSeed();
    expect(s.buses.every((b) => b.is_demo && /^RJ00DM/.test(b.registration))).toBe(true);
    expect(s.accidents.every((a) => a.is_demo && a.title.startsWith("DEMO"))).toBe(true);
    expect(s.accident_sources.every((x) => x.url.startsWith("https://example.org/"))).toBe(true);
  });
});

describe("sameOrigin with a trusted portfolio domain", () => {
  it("accepts the site URL host and rejects others", async () => {
    const { sameOrigin } = await import("@/lib/security/request");
    const prev = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://ddhruvvv.tech";
    const req = (origin: string) => new Request("https://lagaam.onrender.com/Lagaam/api/reports", { method: "POST", headers: { origin, host: "lagaam.onrender.com" } });
    expect(sameOrigin(req("https://ddhruvvv.tech"))).toBe(true);
    expect(sameOrigin(req("https://lagaam.onrender.com"))).toBe(true);
    expect(sameOrigin(req("https://evil.example"))).toBe(false);
    process.env.NEXT_PUBLIC_SITE_URL = prev;
  });
});
