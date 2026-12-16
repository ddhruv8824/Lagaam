import type { Db } from "../data/db";
import type { BusProfile, BusSummary, PublicAccident, PublicReport, PublicStats, Report } from "../types";
import type { ViolationCode } from "../config/violations";
import { VIOLATIONS } from "../config/violations";
import { BUS_TYPES } from "../config/bus-types";
import { SITE } from "../config/site";
import { independentReviewedCount } from "../scoring";
import { normalizeRegistration } from "../registration";
import { istDateKey } from "../time";
import { loadReports } from "./common";

/** A report becomes public only once a moderator has approved it. */
const isPublic = (r: Report) => r.status === "approved";

function toPublicReport(r: Report, evidence: { id: string; kind: "image" | "video"; report_id: string | null; is_public: boolean }[]): PublicReport {
  return {
    tracking_id: r.tracking_id,
    district: r.district,
    location: r.location,
    incident_at: r.incident_at,
    violations: r.violations,
    summary: r.public_summary ?? "",
    status: r.status,
    reporter_label: r.hide_identity ? "" : r.reporter_name.split(" ")[0],
    involvement: r.involvement,
    complaint_filed: r.complaint_filed,
    is_demo: r.is_demo,
    evidence: evidence.filter((e) => e.report_id === r.id && e.is_public).map((e) => ({ id: e.id, kind: e.kind })),
  };
}

export async function getPublicStats(db: Db): Promise<PublicStats> {
  const [reports, accidents] = await Promise.all([db.select("reports"), db.select("accidents")]);
  const counted = reports.filter((r) => r.status !== "duplicate");
  const dayAgo = Date.now() - 24 * 3600_000;
  return {
    totalReports: counted.length,
    reviewedReports: counted.filter((r) => r.status === "approved").length,
    uniqueBuses: new Set(counted.map((r) => r.bus_id)).size,
    accidents24h: accidents.filter((a) => a.incident_type === "accident" && new Date(a.occurred_at).getTime() >= dayAgo).length,
    hasDemoData: reports.some((r) => r.is_demo) || accidents.some((a) => a.is_demo),
  };
}

export interface BusFilters {
  q?: string;
  district?: string;
  violation?: string;
  type?: string;
  from?: string;
  to?: string;
  sort?: "latest" | "reviewed";
  page?: number;
  pageSize?: number;
}

export async function listBusSummaries(db: Db, f: BusFilters = {}): Promise<{ items: BusSummary[]; total: number; page: number; pages: number }> {
  const [buses, reports] = await Promise.all([db.select("buses"), loadReports(db)]);
  const q = f.q ? normalizeRegistration(f.q) : "";
  const fromMs = f.from ? new Date(`${f.from}T00:00:00+05:30`).getTime() : -Infinity;
  const toMs = f.to ? new Date(`${f.to}T23:59:59+05:30`).getTime() : Infinity;

  const items: BusSummary[] = [];
  for (const bus of buses) {
    if (q && !bus.registration.includes(q)) continue;
    if (f.type && bus.bus_type !== f.type) continue;
    const all = reports.filter((r) => r.bus_id === bus.id && r.status !== "duplicate");
    const pub = all.filter(isPublic).filter((r) => {
      const t = new Date(r.incident_at).getTime();
      return t >= fromMs && t <= toMs && (!f.district || r.district === f.district) && (!f.violation || r.violations.includes(f.violation as ViolationCode));
    });
    // Unreviewed complaints never put a bus in the public registry.
    if (!pub.length) continue;
    const reviewed = independentReviewedCount(all);
    items.push({
      id: bus.id,
      registration: bus.registration,
      operator: bus.operator,
      bus_type: bus.bus_type,
      districts: bus.districts,
      total_reports: all.length,
      reviewed_reports: reviewed,
      last_report_at: pub.map((r) => r.incident_at).sort().at(-1) ?? null,
      violations: [...new Set(pub.flatMap((r) => r.violations))],
      is_demo: bus.is_demo,
    });
  }
  items.sort((a, b) =>
    f.sort === "reviewed"
      ? b.reviewed_reports - a.reviewed_reports || (b.last_report_at ?? "").localeCompare(a.last_report_at ?? "")
      : (b.last_report_at ?? "").localeCompare(a.last_report_at ?? ""),
  );
  const pageSize = f.pageSize ?? SITE.pageSize;
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(Math.max(1, f.page ?? 1), pages);
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pages };
}

export async function getBusProfile(db: Db, registration: string): Promise<BusProfile | null> {
  const reg = normalizeRegistration(registration);
  const [bus] = await db.select("buses", { registration: reg });
  if (!bus) return null;
  const [reports, evidence] = await Promise.all([loadReports(db, { bus_id: bus.id }), db.select("evidence", { is_public: true })]);
  const all = reports.filter((r) => r.status !== "duplicate");
  const pub = all.filter(isPublic).sort((a, b) => b.incident_at.localeCompare(a.incident_at));
  const counts = new Map<ViolationCode, number>();
  pub.forEach((r) => r.violations.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1)));
  return {
    id: bus.id,
    registration: bus.registration,
    operator: bus.operator,
    bus_type: bus.bus_type,
    districts: bus.districts,
    total_reports: all.length,
    reviewed_reports: independentReviewedCount(all),
    last_report_at: pub[0]?.incident_at ?? null,
    violations: [...counts.keys()],
    is_demo: bus.is_demo,
    official_ack_status: bus.official_ack_status,
    official_ack_note: bus.official_ack_note,
    violation_breakdown: [...counts.entries()].map(([code, count]) => ({ code, count })).sort((a, b) => b.count - a.count),
    timeline: pub.map((r) => toPublicReport(r, evidence)),
  };
}

export async function listAccidents(db: Db, f: { days?: number; district?: string; limit?: number } = {}): Promise<PublicAccident[]> {
  const [accidents, sources] = await Promise.all([db.select("accidents"), db.select("accident_sources")]);
  const since = f.days ? Date.now() - f.days * 24 * 3600_000 : -Infinity;
  return accidents
    .filter((a) => new Date(a.occurred_at).getTime() >= since && (!f.district || a.district === f.district))
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))
    .slice(0, f.limit ?? 500)
    .map((a) => {
      const own = sources.filter((s) => s.accident_id === a.id).sort((x, y) => Number(y.is_official) - Number(x.is_official));
      const casualtySource = a.casualties_source_id ? own.find((s) => s.id === a.casualties_source_id) : undefined;
      const { deaths, injuries, casualties_source_id: _c, ...rest } = a;
      void _c;
      return {
        ...rest,
        sources: own,
        // Casualty figures are only published when tied to a recorded source.
        casualties: casualtySource && (deaths !== null || injuries !== null) ? { deaths, injuries, source: casualtySource } : null,
      };
    });
}

export interface StatsFilters {
  from?: string;
  to?: string;
  district?: string;
}

export async function getStatsData(db: Db, f: StatsFilters = {}) {
  const [reports, accidents] = await Promise.all([loadReports(db), db.select("accidents")]);
  const fromMs = f.from ? new Date(`${f.from}T00:00:00+05:30`).getTime() : Date.now() - 90 * 24 * 3600_000;
  const toMs = f.to ? new Date(`${f.to}T23:59:59+05:30`).getTime() : Date.now();
  const inRange = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= fromMs && t <= toMs;
  };
  const rs = reports.filter((r) => r.status !== "duplicate" && inRange(r.created_at) && (!f.district || r.district === f.district));
  const as = accidents.filter((a) => inRange(a.occurred_at) && (!f.district || a.district === f.district));

  // Weekly buckets keyed by IST date of week start (Monday)
  const weekKey = (iso: string) => {
    const d = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
    const day = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - day);
    return d.toISOString().slice(0, 10);
  };
  const weeks = new Map<string, { week: string; reports: number; reviewed: number; accidents: number }>();
  const bump = (k: string) => weeks.get(k) ?? weeks.set(k, { week: k, reports: 0, reviewed: 0, accidents: 0 }).get(k)!;
  rs.forEach((r) => {
    const w = bump(weekKey(r.created_at));
    w.reports++;
    if (r.status === "approved") w.reviewed++;
  });
  as.forEach((a) => bump(weekKey(a.occurred_at)).accidents++);

  const tally = <K extends string>(keys: K[]) => {
    const m = new Map<K, number>();
    keys.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
    return [...m.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
  };

  return {
    range: { from: istDateKey(new Date(fromMs)), to: istDateKey(new Date(toMs)) },
    total: rs.length,
    overTime: [...weeks.values()].sort((a, b) => a.week.localeCompare(b.week)),
    byDistrict: tally(rs.map((r) => r.district)),
    byViolation: tally(rs.flatMap((r) => r.violations)).filter((v) => VIOLATIONS.some((x) => x.code === v.key)),
    byBusType: tally(rs.map((r) => r.bus_type)).filter((b) => (BUS_TYPES as readonly string[]).includes(b.key)),
    byStatus: [
      { key: "approved", count: rs.filter((r) => r.status === "approved").length },
      { key: "pending", count: rs.filter((r) => r.status === "pending" || r.status === "needs_evidence").length },
      { key: "rejected", count: rs.filter((r) => r.status === "rejected").length },
    ],
    hasDemoData: rs.some((r) => r.is_demo) || as.some((a) => a.is_demo),
  };
}

export type StatsData = Awaited<ReturnType<typeof getStatsData>>;

/** Evidence the public may view: moderated, redaction confirmed, attached to an approved report. */
export async function getPublicEvidence(db: Db, id: string) {
  const ev = await db.get("evidence", id);
  if (!ev || !ev.is_public || !ev.redaction_confirmed || !ev.public_path || !ev.report_id) return null;
  const report = await db.get("reports", ev.report_id);
  if (!report || report.status !== "approved") return null;
  return ev;
}
