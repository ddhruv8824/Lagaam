import type { Db } from "../data/db";
import type { BusType } from "../config/bus-types";
import type { ViolationCode } from "../config/violations";
import type { ComplaintFiled, GoodDeedCode, Involvement } from "../types";
import { SERIOUS } from "../config/labels";
import { independentReviewedCount } from "../scoring";
import { loadReports } from "./common";

const DAY = 24 * 3600_000;
export const FOLLOW_UP_DAYS = 30;

export type EscalationChip =
  | { kind: "none" }
  | { kind: "draft" }
  | { kind: "sent"; daysToFollowUp: number };

export interface HomeBus {
  id: string;
  registration: string;
  operator: string | null;
  bus_type: BusType;
  districts: string[];
  reviewed: number;
  topViolation: ViolationCode | null;
  counts: { code: ViolationCode; count: number }[];
  photoId: string | null;
  escalation: EscalationChip;
  is_demo: boolean;
}

export interface HomeTicket {
  tracking_id: string;
  registration: string;
  bus_type: BusType;
  district: string;
  location: string;
  incident_at: string;
  violations: ViolationCode[];
  summary: string;
  reporter_label: string;
  involvement: Involvement;
  complaint_filed: ComplaintFiled;
  photoId: string | null;
  is_demo: boolean;
}

export interface HomeNews {
  id: string;
  title: string;
  publisher: string;
  url: string;
  published_at: string | null;
  is_official: boolean;
  district: string;
  is_demo: boolean;
}

export interface HomeGoodDeed {
  id: string;
  registration: string;
  operator: string | null;
  district: string;
  location: string;
  deeds: GoodDeedCode[];
  note: string;
  reporter_label: string;
  created_at: string;
  is_demo: boolean;
}

/**
 * Everything the homepage needs, computed only from moderated (approved) data
 * for anything that names a bus. Counts of submissions are aggregate only.
 */
export async function getHomeData(db: Db, now = Date.now()) {
  const [buses, reports, evidence, complaints, accidents, sources, deeds] = await Promise.all([
    db.select("buses"),
    loadReports(db),
    db.select("evidence", { is_public: true }),
    db.select("authority_complaints"),
    db.select("accidents"),
    db.select("accident_sources"),
    db.select("good_deeds", { status: "approved" }),
  ]);

  const counted = reports.filter((r) => r.status !== "duplicate");
  const approved = counted.filter((r) => r.status === "approved");
  const dayAgo = now - DAY;
  const last24 = counted.filter((r) => new Date(r.created_at).getTime() >= dayAgo);
  const approved24 = approved.filter((r) => new Date(r.incident_at).getTime() >= dayAgo || new Date(r.created_at).getTime() >= dayAgo);

  const top = <K extends string>(keys: K[]): { key: K; count: number } | null => {
    const m = new Map<K, number>();
    keys.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
    let best: { key: K; count: number } | null = null;
    for (const [key, count] of m) if (!best || count > best.count) best = { key, count };
    return best;
  };

  const photoFor = (reportIds: string[]) =>
    evidence.find((e) => e.kind === "image" && e.redaction_confirmed && e.report_id && reportIds.includes(e.report_id))?.id ?? null;

  const escalationFor = (busId: string): EscalationChip => {
    const own = complaints.filter((c) => c.bus_id === busId).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const sent = own.find((c) => c.status === "approved" || c.status === "sent" || c.status === "closed");
    if (sent) {
      const due = new Date(sent.created_at).getTime() + FOLLOW_UP_DAYS * DAY;
      return { kind: "sent", daysToFollowUp: Math.max(0, Math.ceil((due - now) / DAY)) };
    }
    if (own.some((c) => c.status === "draft")) return { kind: "draft" };
    return { kind: "none" };
  };

  const ranked: HomeBus[] = buses
    .map((bus) => {
      const own = counted.filter((r) => r.bus_id === bus.id);
      const pub = own.filter((r) => r.status === "approved");
      const m = new Map<ViolationCode, number>();
      pub.forEach((r) => r.violations.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1)));
      const counts = [...m.entries()].map(([code, count]) => ({ code, count })).sort((a, b) => b.count - a.count);
      return {
        id: bus.id,
        registration: bus.registration,
        operator: bus.operator,
        bus_type: bus.bus_type,
        districts: bus.districts,
        reviewed: independentReviewedCount(own),
        topViolation: counts[0]?.code ?? null,
        counts,
        photoId: photoFor(pub.map((r) => r.id)),
        escalation: escalationFor(bus.id),
        is_demo: bus.is_demo,
      };
    })
    .filter((b) => b.reviewed > 0)
    .sort((a, b) => b.reviewed - a.reviewed || a.registration.localeCompare(b.registration));

  // Award: most reviewed reports flagged as accident involvement.
  const accidentCounts = ranked
    .map((b) => ({ bus: b, count: b.counts.find((c) => c.code === "accident")?.count ?? 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  const busById = new Map(buses.map((b) => [b.id, b]));
  const latest: HomeTicket[] = [...approved]
    .sort((a, b) => b.incident_at.localeCompare(a.incident_at))
    .slice(0, 6)
    .map((r) => ({
      tracking_id: r.tracking_id,
      registration: r.registration,
      bus_type: busById.get(r.bus_id)?.bus_type ?? r.bus_type,
      district: r.district,
      location: r.location,
      incident_at: r.incident_at,
      violations: r.violations,
      summary: r.public_summary ?? "",
      reporter_label: r.hide_identity ? "" : r.reporter_name.split(" ")[0],
      involvement: r.involvement,
      complaint_filed: r.complaint_filed,
      photoId: photoFor([r.id]),
      is_demo: r.is_demo,
    }));

  const accById = new Map(accidents.map((a) => [a.id, a]));
  const news: HomeNews[] = sources
    .filter((s) => accById.has(s.accident_id))
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
    .slice(0, 4)
    .map((s) => {
      const a = accById.get(s.accident_id)!;
      return { id: s.id, title: s.title, publisher: s.publisher, url: s.url, published_at: s.published_at, is_official: s.is_official, district: a.district, is_demo: a.is_demo };
    });

  const goodSorted = [...deeds].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const goodTop = top(deeds.map((d) => d.registration));
  const goodTopBus = goodTop ? buses.find((b) => b.registration === goodTop.key) : undefined;

  const mostToday = top(approved24.map((r) => r.registration));

  return {
    hasDemoData: counted.some((r) => r.is_demo) || accidents.some((a) => a.is_demo) || deeds.some((d) => d.is_demo),
    card: {
      totalReports: counted.length,
      buses: new Set(counted.map((r) => r.bus_id)).size,
      people: new Set(counted.map((r) => r.submitter_hash)).size,
      last24h: last24.length,
      topDistrict: top(last24.map((r) => r.district)) ?? top(counted.map((r) => r.district)),
      topReason: top(last24.flatMap((r) => r.violations)) ?? top(counted.flatMap((r) => r.violations)),
      mostReported: mostToday,
      complaintsSent: complaints.filter((c) => c.status !== "draft").length,
      acknowledged: buses.filter((b) => b.official_ack_status === "acknowledged" || b.official_ack_status === "action_reported").length,
    },
    adda: ranked.slice(0, 7),
    offences: ranked.slice(0, 9),
    offencesMore: Math.max(0, ranked.length - 9),
    award: accidentCounts[0] ?? null,
    leaderboard: ranked.slice(0, 10),
    latest,
    news,
    good: {
      items: goodSorted.slice(0, 6).map<HomeGoodDeed>((d) => ({
        id: d.id,
        registration: d.registration,
        operator: d.operator,
        district: d.district,
        location: d.location,
        deeds: d.deeds,
        note: d.note,
        reporter_label: d.reporter_name.split(" ")[0] ?? "",
        created_at: d.created_at,
        is_demo: d.is_demo,
      })),
      total: deeds.length,
      top: goodTop && goodTopBus ? { registration: goodTop.key, operator: goodTopBus.operator, count: goodTop.count, bus_type: goodTopBus.bus_type } : null,
    },
  };
}

export type HomeData = Awaited<ReturnType<typeof getHomeData>>;
export const isSerious = (c: ViolationCode) => (SERIOUS as readonly string[]).includes(c);
