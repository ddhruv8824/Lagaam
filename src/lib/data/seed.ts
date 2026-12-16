/**
 * DEMONSTRATION DATA ONLY.
 * Every registration uses RTO code "00" (which does not exist) and the
 * series "DM" — e.g. RJ 00 DM 0101 — so no record can be mistaken for a real
 * vehicle. Accident records are explicitly fictional and link only to
 * example.org placeholders. Nothing here describes a real event.
 */
import type { TableName, Tables, ReportRow } from "./db";
import type { Accident, AccidentSource, AuthorityComplaint, Bus, GoodDeed, ReportViolation, ReportStatus } from "../types";
import type { ViolationCode } from "../config/violations";
import type { BusType } from "../config/bus-types";

function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const DEMO_BUSES: { reg: string; operator: string | null; type: BusType; districts: string[] }[] = [
  { reg: "RJ00DM0101", operator: "Thar Demo Travels", type: "sleeper", districts: ["JAI", "UDA"] },
  { reg: "RJ00DM0202", operator: "Marudhar Demo Roadlines", type: "private", districts: ["JOD", "PAL"] },
  { reg: "RJ00DM0303", operator: "RSRTC Demo Depot", type: "rsrtc", districts: ["KOT", "BUN"] },
  { reg: "RJ00DM0404", operator: "Demo Public School", type: "school", districts: ["AJM"] },
  { reg: "RJ00DM0505", operator: "Dhora Demo Express", type: "sleeper", districts: ["BIK", "JAI"] },
  { reg: "RJ00DM0606", operator: "RSRTC Demo Depot", type: "rsrtc", districts: ["ALW", "BHA"] },
  { reg: "RJ00DM0707", operator: "Aravali Demo Tours", type: "private", districts: ["RAJ", "UDA"] },
  { reg: "RJ00DM0808", operator: null, type: "private", districts: ["SIK"] },
  { reg: "RJ00DM0909", operator: "Sonar Demo Coaches", type: "sleeper", districts: ["JSL", "JOD"] },
  { reg: "RJ00DM1010", operator: null, type: "school", districts: ["BHI"] },
  { reg: "RJ00DM1111", operator: "RSRTC Demo Depot", type: "rsrtc", districts: ["CHI", "UDA"] },
  { reg: "RJ00DM1212", operator: "Registan Demo Motors", type: "private", districts: ["BMR"] },
  { reg: "RJ00DM1313", operator: "Mewar Demo Sleeper", type: "sleeper", districts: ["DUN", "UDA"] },
  { reg: "RJ00DM1414", operator: "Gulabi Demo Lines", type: "private", districts: ["JAI"] },
];

const LOCATIONS: Record<string, string[]> = {
  JAI: ["Tonk Road near Sanganer (demo)", "Ajmer Road flyover (demo)", "Sikar Road bypass (demo)"],
  UDA: ["Udaipur–Ahmedabad highway (demo)", "Pratap Nagar circle (demo)"],
  JOD: ["Jodhpur–Pali road (demo)", "Paota circle (demo)"],
  PAL: ["Pali bypass (demo)"],
  KOT: ["Kota–Baran road (demo)", "Nayapura bridge (demo)"],
  BUN: ["Bundi bypass (demo)"],
  AJM: ["Ajmer–Pushkar road (demo)", "Madar gate (demo)"],
  BIK: ["Bikaner–Jaipur highway (demo)"],
  ALW: ["Alwar–Bhiwadi road (demo)"],
  BHA: ["Bharatpur bypass (demo)"],
  RAJ: ["Nathdwara road (demo)"],
  SIK: ["Sikar–Jhunjhunu road (demo)"],
  JSL: ["Jaisalmer–Barmer road (demo)"],
  BHI: ["Bhilwara–Chittor road (demo)"],
  CHI: ["Chittorgarh fort road (demo)"],
  BMR: ["Barmer city bypass (demo)"],
  DUN: ["Dungarpur–Udaipur road (demo)"],
};

const DESCRIPTIONS: Partial<Record<ViolationCode, string>> = {
  overspeeding: "Sample description: bus appeared to travel well above the posted limit through a crowded stretch.",
  dangerous_overtaking: "Sample description: bus overtook on a blind curve, forcing oncoming two-wheelers off the road.",
  wrong_side: "Sample description: bus drove on the wrong side of a divided road for several hundred metres.",
  signal_jumping: "Sample description: bus crossed the junction after the signal had turned red.",
  overloading: "Sample description: passengers were seated on the roof and hanging from the door.",
  phone_use: "Sample description: driver appeared to be talking on a handheld phone while driving.",
  sudden_braking: "Sample description: abrupt braking caused standing passengers to fall.",
  unsafe_stopping: "Sample description: bus stopped in the middle lane of a highway to pick up passengers.",
  lane_changes: "Sample description: repeated sudden lane changes without indicators in heavy traffic.",
  reckless: "Sample description: general reckless driving with tailgating and horn intimidation.",
  accident: "Sample description: bus was involved in a collision with a parked vehicle.",
};

const ALL_V: ViolationCode[] = [
  "overspeeding", "dangerous_overtaking", "wrong_side", "signal_jumping", "overloading", "phone_use",
  "sudden_braking", "unsafe_stopping", "lane_changes", "reckless", "accident",
];

export function buildSeed(now = Date.now()): { [K in TableName]: Tables[K][] } {
  const rand = prng(20261216);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();
  const DAY = 86400_000;

  const buses: Bus[] = DEMO_BUSES.map((b, i) => ({
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    registration: b.reg,
    operator: b.operator,
    bus_type: b.type,
    districts: b.districts,
    is_demo: true,
    official_ack_status: i === 0 ? "acknowledged" : i === 2 ? "submitted" : "none",
    official_ack_note:
      i === 0
        ? "DEMO: Complaint receipt acknowledged by the district transport office. Acknowledgement is not a finding."
        : i === 2
          ? "DEMO: Structured complaint submitted for review."
          : null,
    created_at: iso(120 * DAY),
    updated_at: iso(2 * DAY),
  }));

  const reports: ReportRow[] = [];
  const report_violations: ReportViolation[] = [];
  const weights = [9, 7, 6, 3, 6, 2, 4, 2, 3, 1, 2, 1, 2, 1];
  let n = 0;

  buses.forEach((bus, bi) => {
    const count = weights[bi] ?? 1;
    for (let k = 0; k < count; k++) {
      n++;
      const district = pick(bus.districts);
      const ageMs = k === 0 && bi < 4 ? Math.floor(rand() * 18 * 3600_000) + 3600_000 : Math.floor(rand() * 85 * DAY) + DAY / 3;
      const statusRoll = rand();
      const status: ReportStatus = k === 0 && bi < 4 ? "approved" : statusRoll < 0.58 ? "approved" : statusRoll < 0.82 ? "pending" : statusRoll < 0.9 ? "needs_evidence" : "rejected";
      const v1 = pick(ALL_V);
      const vs = new Set<ViolationCode>([v1]);
      if (rand() < 0.45) vs.add(pick(ALL_V));
      const id = `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
      const created = iso(ageMs);
      const incident = iso(ageMs + Math.floor(rand() * 6 * 3600_000));
      reports.push({
        id,
        tracking_id: `LGM-DEMO-${String(n).padStart(4, "0")}`,
        bus_id: bus.id,
        registration: bus.registration,
        operator_text: bus.operator,
        bus_type: bus.bus_type,
        district,
        location: pick(LOCATIONS[district] ?? ["Demo location"]),
        incident_at: incident,
        description: DESCRIPTIONS[v1] ?? "Sample description for demonstration.",
        first_hand: true,
        involvement: rand() < 0.35 ? "affected" : "witness",
        complaint_filed: pick(["none", "none", "unknown", "police", "rto", "settled"] as const),
        status,
        duplicate_of: null,
        incident_group: id,
        reporter_name: `Demo Reporter ${n}`,
        reporter_contact: `demo${n}@example.org`,
        hide_identity: rand() < 0.6,
        consent: true,
        submitter_hash: `demo-${n}`,
        moderator_note: status === "rejected" ? "DEMO: insufficient detail." : null,
        public_summary: status === "approved" ? DESCRIPTIONS[v1] ?? null : null,
        is_demo: true,
        created_at: created,
        reviewed_at: status === "pending" ? null : iso(Math.max(ageMs - DAY / 2, 0)),
        reviewed_by: status === "pending" ? null : "demo-admin",
      });
      vs.forEach((v) => report_violations.push({ report_id: id, violation_code: v }));
    }
  });

  // A demo duplicate: same incident reported twice by different people (merged -> counts once)
  const first = reports[0];
  const dupId = "10000000-0000-4000-8000-999999999999";
  reports.push({
    ...first,
    id: dupId,
    tracking_id: "LGM-DEMO-9999",
    status: "duplicate",
    duplicate_of: first.id,
    incident_group: first.incident_group,
    reporter_name: "Demo Reporter dup",
    reporter_contact: "dup@example.org",
    submitter_hash: "demo-dup",
    public_summary: null,
  });
  report_violations.push({ report_id: dupId, violation_code: "overspeeding" });

  const accidentsRaw: { title: string; type: Accident["incident_type"]; district: string; hoursAgo: number; verification: Accident["verification"]; deaths: number | null; injuries: number | null; withCasualtySource: boolean; sources: number }[] = [
    { title: "DEMO: Sleeper bus overturns on highway stretch (fictional)", type: "accident", district: "JAI", hoursAgo: 6, verification: "source_verified", deaths: 0, injuries: 7, withCasualtySource: true, sources: 2 },
    { title: "DEMO: Bus and truck collision near bypass (fictional)", type: "accident", district: "JOD", hoursAgo: 30, verification: "officially_confirmed", deaths: 2, injuries: 11, withCasualtySource: true, sources: 3 },
    { title: "DEMO: School bus swerves into divider (fictional)", type: "accident", district: "AJM", hoursAgo: 70, verification: "unverified", deaths: null, injuries: null, withCasualtySource: false, sources: 1 },
    { title: "DEMO: Wrong-side bus filmed on expressway (fictional)", type: "unsafe_driving", district: "UDA", hoursAgo: 120, verification: "source_verified", deaths: null, injuries: null, withCasualtySource: false, sources: 1 },
    { title: "DEMO: Roadways bus brake failure on ghat section (fictional)", type: "accident", district: "RAJ", hoursAgo: 240, verification: "disputed", deaths: null, injuries: 3, withCasualtySource: false, sources: 2 },
    { title: "DEMO: Private bus hits stationary tractor (fictional)", type: "accident", district: "KOT", hoursAgo: 400, verification: "source_verified", deaths: 1, injuries: 4, withCasualtySource: true, sources: 1 },
    { title: "DEMO: Overloaded bus with roof passengers stopped (fictional)", type: "unsafe_driving", district: "BMR", hoursAgo: 600, verification: "officially_confirmed", deaths: null, injuries: null, withCasualtySource: false, sources: 1 },
    { title: "DEMO: Night-time sleeper bus fire (fictional)", type: "accident", district: "BIK", hoursAgo: 1100, verification: "source_verified", deaths: 0, injuries: 2, withCasualtySource: true, sources: 2 },
  ];

  const accidents: Accident[] = [];
  const accident_sources: AccidentSource[] = [];
  accidentsRaw.forEach((a, i) => {
    const id = `20000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`;
    const srcIds: string[] = [];
    for (let s = 0; s < a.sources; s++) {
      const sid = `30000000-0000-4000-8000-${String(i * 10 + s + 1).padStart(12, "0")}`;
      srcIds.push(sid);
      accident_sources.push({
        id: sid,
        accident_id: id,
        url: `https://example.org/demo-source/${i + 1}-${s + 1}`,
        publisher: s === 0 && a.verification === "officially_confirmed" ? "Demo District Police (fictional)" : `Demo News Outlet ${String.fromCharCode(65 + s)} (fictional)`,
        title: `${a.title} — placeholder article ${s + 1}`,
        published_at: iso(a.hoursAgo * 3600_000 - (s + 1) * 1800_000),
        is_official: s === 0 && a.verification === "officially_confirmed",
      });
    }
    accidents.push({
      id,
      title: a.title,
      incident_type: a.type,
      district: a.district,
      location: pick(LOCATIONS[a.district] ?? ["Demo location"]),
      occurred_at: iso(a.hoursAgo * 3600_000),
      description:
        "This is a fictional demonstration record used to show how the tracker groups multiple sources into a single incident. It does not describe a real event.",
      verification: a.verification,
      deaths: a.deaths,
      injuries: a.injuries,
      casualties_source_id: a.withCasualtySource ? srcIds[0] : null,
      bus_id: i === 1 ? buses[1].id : null,
      is_demo: true,
      created_at: iso(a.hoursAgo * 3600_000 - 3600_000),
    });
  });

  // DEMO escalation pipeline: one complaint approved (sent), one awaiting approval.
  const complaints: AuthorityComplaint[] = [
    { id: "50000000-0000-4000-8000-000000000001", bus_id: buses[0].id, district: "UDA", body: "DEMO complaint text.", report_ids: [], status: "approved", recipient_email: "dto-demo@example.org", recipient_verified: true, sharing_basis: "DEMO: reporter consent at submission.", created_by: "demo-admin", approved_by: "demo-admin", created_at: iso(12 * DAY) },
    { id: "50000000-0000-4000-8000-000000000002", bus_id: buses[1].id, district: "JOD", body: "DEMO complaint text.", report_ids: [], status: "draft", recipient_email: null, recipient_verified: false, sharing_basis: null, created_by: "demo-admin", approved_by: null, created_at: iso(2 * DAY) },
    { id: "50000000-0000-4000-8000-000000000003", bus_id: buses[2].id, district: "KOT", body: "DEMO complaint text.", report_ids: [], status: "approved", recipient_email: "dto-demo@example.org", recipient_verified: true, sharing_basis: "DEMO: reporter consent at submission.", created_by: "demo-admin", approved_by: "demo-admin", created_at: iso(27 * DAY) },
  ];

  const deedRows: [number, string, GoodDeed["deeds"], string, number][] = [
    [9, "Jaisalmer bus stand (demo)", ["waited_for_passenger", "helped_elderly", "polite_crew"], "Sample: the crew waited for an elderly couple and helped them with their luggage.", 3],
    [9, "Jodhpur–Jaisalmer road (demo)", ["safe_driving", "stopped_properly"], "Sample: calm, steady driving all the way, stopped only at proper stops.", 9],
    [3, "Ajmer city (demo)", ["kind_to_students", "safe_driving"], "Sample: the school bus driver waits until every child is seated before moving.", 15],
    [5, "Bikaner bypass (demo)", ["helped_at_accident"], "Sample: the bus stopped to help a two-wheeler rider after a fall and called 112.", 22],
  ];
  const good_deeds: GoodDeed[] = deedRows.map(([bi, location, deeds, note, days], i) => ({
    id: `60000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    bus_id: buses[bi].id,
    registration: buses[bi].registration,
    operator: buses[bi].operator,
    district: buses[bi].districts[0],
    location,
    deeds,
    note,
    reporter_name: `Demo Rider ${i + 1}`,
    reporter_contact: `rider${i + 1}@example.org`,
    submitter_hash: `demo-good-${i}`,
    status: "approved",
    is_demo: true,
    created_at: iso(days * DAY),
  }));

  return {
    users: [
      { id: "demo-admin", email: "admin@lagaam.demo", display_name: "Demo Admin", role: "admin", created_at: iso(200 * DAY) },
      { id: "demo-moderator", email: "moderator@lagaam.demo", display_name: "Demo Moderator", role: "moderator", created_at: iso(200 * DAY) },
    ],
    buses,
    reports,
    report_violations,
    evidence: [],
    accidents,
    accident_sources,
    authority_complaints: complaints,
    correction_requests: [
      {
        id: "40000000-0000-4000-8000-000000000001",
        bus_id: buses[1].id,
        report_tracking_id: null,
        kind: "operator_response",
        requester_name: "Demo Operator (fictional)",
        requester_contact: "operator@example.org",
        message: "DEMO: We have counselled the driver and installed a speed governor. Please add our response to the profile.",
        status: "open",
        resolution_note: null,
        created_at: iso(3 * DAY),
      },
    ],
    moderation_logs: [],
    good_deeds,
  };
}
