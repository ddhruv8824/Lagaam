import type { BusType } from "./config/bus-types";
import type { ViolationCode } from "./config/violations";

/** ISO-8601 timestamp string (stored as timestamptz, displayed in Asia/Kolkata). */
export type Timestamp = string;

export type UserRole = "citizen" | "moderator" | "admin";

export interface User {
  id: string;
  email: string | null;
  display_name: string | null;
  role: UserRole;
  created_at: Timestamp;
}

export interface District {
  code: string;
  name_en: string;
  name_hi: string;
  division: string;
  active: boolean;
}

export interface Bus {
  id: string;
  registration: string;
  operator: string | null;
  bus_type: BusType;
  districts: string[];
  is_demo: boolean;
  official_ack_status: "none" | "submitted" | "acknowledged" | "action_reported";
  official_ack_note: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type Involvement = "witness" | "affected";
export type ComplaintFiled = "police" | "rto" | "settled" | "none" | "unknown";

export type ReportStatus = "pending" | "needs_evidence" | "approved" | "rejected" | "duplicate";

export interface Report {
  id: string;
  tracking_id: string;
  bus_id: string;
  registration: string;
  operator_text: string | null;
  bus_type: BusType;
  district: string;
  location: string;
  incident_at: Timestamp;
  description: string;
  first_hand: boolean;
  /** Did the reporter watch it happen, or were they directly affected? */
  involvement: Involvement;
  /** Whether the reporter already complained elsewhere. */
  complaint_filed: ComplaintFiled;
  status: ReportStatus;
  /** Report this one was merged into when status = duplicate. */
  duplicate_of: string | null;
  /** Group id shared by reports describing the same incident; only one counts toward score. */
  incident_group: string;
  reporter_name: string;
  /** PRIVATE — never sent to public clients. */
  reporter_contact: string;
  hide_identity: boolean;
  consent: boolean;
  /** SHA-256 of IP + salt, for spam detection only. */
  submitter_hash: string;
  moderator_note: string | null;
  public_summary: string | null;
  is_demo: boolean;
  created_at: Timestamp;
  reviewed_at: Timestamp | null;
  reviewed_by: string | null;
  violations: ViolationCode[];
}

export interface ViolationType {
  code: ViolationCode;
  name_en: string;
  name_hi: string;
  weight: number;
}

export interface ReportViolation {
  report_id: string;
  violation_code: ViolationCode;
}

export type EvidenceKind = "image" | "video";

export interface Evidence {
  id: string;
  report_id: string | null;
  kind: EvidenceKind;
  mime_type: string;
  size_bytes: number;
  /** Path in the PRIVATE bucket. */
  storage_path: string;
  /** Path in the PUBLIC bucket — set only after moderation + redaction. */
  public_path: string | null;
  is_public: boolean;
  redaction_confirmed: boolean;
  original_name: string;
  created_at: Timestamp;
}

export type VerificationStatus = "unverified" | "source_verified" | "officially_confirmed" | "disputed";

export interface Accident {
  id: string;
  title: string;
  incident_type: "accident" | "unsafe_driving" | "other";
  district: string;
  location: string;
  occurred_at: Timestamp;
  description: string;
  verification: VerificationStatus;
  /** Shown publicly only when casualties_source_id references a reliable source. */
  deaths: number | null;
  injuries: number | null;
  casualties_source_id: string | null;
  bus_id: string | null;
  is_demo: boolean;
  created_at: Timestamp;
}

export interface AccidentSource {
  id: string;
  accident_id: string;
  url: string;
  publisher: string;
  title: string;
  published_at: Timestamp | null;
  is_official: boolean;
}

export type ComplaintStatus = "draft" | "approved" | "sent" | "closed";

export interface AuthorityComplaint {
  id: string;
  bus_id: string;
  district: string;
  body: string;
  report_ids: string[];
  status: ComplaintStatus;
  recipient_email: string | null;
  recipient_verified: boolean;
  sharing_basis: string | null;
  created_by: string;
  approved_by: string | null;
  created_at: Timestamp;
}

export type CorrectionKind = "correction" | "operator_response" | "removal" | "privacy";

export interface CorrectionRequest {
  id: string;
  bus_id: string | null;
  report_tracking_id: string | null;
  kind: CorrectionKind;
  requester_name: string;
  /** PRIVATE */
  requester_contact: string;
  message: string;
  status: "open" | "resolved" | "rejected";
  resolution_note: string | null;
  created_at: Timestamp;
}

export type ModerationAction =
  | "approve"
  | "reject"
  | "request_evidence"
  | "merge_duplicate"
  | "publish_evidence"
  | "unpublish_evidence"
  | "update_bus"
  | "create_accident"
  | "update_accident"
  | "delete_accident"
  | "resolve_correction"
  | "draft_complaint"
  | "approve_complaint"
  | "moderate_good_deed"
  | "login";

export interface ModerationLog {
  id: string;
  actor_id: string;
  actor_label: string;
  action: ModerationAction;
  entity: string;
  entity_id: string;
  note: string | null;
  created_at: Timestamp;
}

/* ---------- Public (sanitised) shapes ---------- */

export interface PublicReport {
  tracking_id: string;
  district: string;
  location: string;
  incident_at: Timestamp;
  violations: ViolationCode[];
  summary: string;
  status: ReportStatus;
  reporter_label: string;
  involvement: Involvement;
  complaint_filed: ComplaintFiled;
  is_demo: boolean;
  evidence: { id: string; kind: EvidenceKind }[];
}

export interface BusSummary {
  id: string;
  registration: string;
  operator: string | null;
  bus_type: BusType;
  districts: string[];
  total_reports: number;
  reviewed_reports: number;
  last_report_at: Timestamp | null;
  violations: ViolationCode[];
  is_demo: boolean;
}

export interface BusProfile extends BusSummary {
  official_ack_status: Bus["official_ack_status"];
  official_ack_note: string | null;
  violation_breakdown: { code: ViolationCode; count: number }[];
  timeline: PublicReport[];
}

export interface PublicAccident extends Omit<Accident, "deaths" | "injuries" | "casualties_source_id"> {
  sources: AccidentSource[];
  casualties: { deaths: number | null; injuries: number | null; source: AccidentSource } | null;
}

export interface PublicStats {
  totalReports: number;
  reviewedReports: number;
  uniqueBuses: number;
  accidents24h: number;
  hasDemoData: boolean;
}

export interface TrackStatus {
  tracking_id: string;
  status: ReportStatus;
  registration: string;
  created_at: Timestamp;
  reviewed_at: Timestamp | null;
  public_note: string | null;
}

export const GOOD_DEEDS = [
  "safe_driving",
  "waited_for_passenger",
  "helped_elderly",
  "kind_to_students",
  "stopped_properly",
  "helped_at_accident",
  "returned_lost_item",
  "polite_crew",
] as const;
export type GoodDeedCode = (typeof GOOD_DEEDS)[number];

/** A citizen's appreciation of a bus crew. Published only after moderation. */
export interface GoodDeed {
  id: string;
  bus_id: string;
  registration: string;
  operator: string | null;
  district: string;
  location: string;
  deeds: GoodDeedCode[];
  note: string;
  reporter_name: string;
  /** PRIVATE */
  reporter_contact: string;
  submitter_hash: string;
  status: "pending" | "approved" | "rejected";
  is_demo: boolean;
  created_at: Timestamp;
}
