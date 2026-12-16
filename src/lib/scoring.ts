import { VIOLATIONS, type ViolationCode } from "./config/violations";
import type { Report } from "./types";

export type WeightTable = Partial<Record<ViolationCode, number>>;

export const DEFAULT_WEIGHTS: WeightTable = Object.fromEntries(
  VIOLATIONS.map((v) => [v.code, v.weight]),
) as WeightTable;

/**
 * Internal prioritisation score for moderator review / escalation.
 *
 * Rules:
 *  - Only APPROVED (independently reviewed) reports contribute.
 *  - Reports sharing an `incident_group` describe the same incident; the group
 *    contributes once, using the union of its violation categories.
 *  - Within one incident each category counts once.
 *
 * This is NOT a determination that any vehicle or driver is guilty.
 */
export function priorityScore(reports: Pick<Report, "status" | "incident_group" | "violations">[], weights: WeightTable = DEFAULT_WEIGHTS): number {
  const groups = new Map<string, Set<ViolationCode>>();
  for (const r of reports) {
    if (r.status !== "approved") continue;
    const set = groups.get(r.incident_group) ?? new Set<ViolationCode>();
    r.violations.forEach((v) => set.add(v));
    groups.set(r.incident_group, set);
  }
  let score = 0;
  for (const set of groups.values()) {
    for (const v of set) score += weights[v] ?? 1;
  }
  return score;
}

/** Number of independent reviewed incidents (duplicates collapsed). */
export function independentReviewedCount(reports: Pick<Report, "status" | "incident_group">[]): number {
  return new Set(reports.filter((r) => r.status === "approved").map((r) => r.incident_group)).size;
}

/** Score for a single pending report — used to sort the moderation queue. */
export function pendingReportPriority(r: Pick<Report, "violations">, weights: WeightTable = DEFAULT_WEIGHTS): number {
  return [...new Set(r.violations)].reduce((s, v) => s + (weights[v] ?? 1), 0);
}
