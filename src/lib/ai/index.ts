/**
 * Optional AI integration points. The MVP ships with no-op / heuristic
 * implementations so no paid AI service is required. Swap any provider in
 * `getAiProviders()` (e.g. driven by env vars) without touching callers.
 *
 * Rule: AI output is ALWAYS a suggestion shown to a human moderator. It never
 * approves reports, publishes evidence, or creates accident records on its own.
 */
import type { ViolationCode } from "../config/violations";
import type { Report } from "../types";
import { isValidRegistration, normalizeRegistration } from "../registration";

export interface PlateOcrProvider {
  /** Suggest registration numbers visible in an image. */
  readPlates(image: Uint8Array, mime: string): Promise<{ registration: string; confidence: number }[]>;
}

export interface NewsExtractionProvider {
  /** Extract structured incident fields from a news article URL/body. Must cite the source; never invent facts. */
  extract(input: { url: string; html?: string }): Promise<{
    title: string;
    district?: string;
    location?: string;
    occurred_at?: string;
    deaths?: number | null;
    injuries?: number | null;
    quotedEvidence: string[];
  } | null>;
}

export interface DuplicateDetector {
  /** Score 0–1 for how likely two reports describe the same incident. */
  similarity(a: Pick<Report, "bus_id" | "incident_at" | "location" | "description">, b: Pick<Report, "bus_id" | "incident_at" | "location" | "description">): Promise<number>;
}

export interface EvidenceClassifier {
  /** Flag likely faces/plates needing redaction and suggested violation categories. */
  classify(media: Uint8Array, mime: string): Promise<{ needsRedaction: boolean; suggested: ViolationCode[]; unsafe: boolean }>;
}

export interface ComplaintSummarizer {
  summarize(reports: Report[]): Promise<string>;
}

/* ---------- Free, local defaults ---------- */

const noopOcr: PlateOcrProvider = { async readPlates() { return []; } };

const noopNews: NewsExtractionProvider = { async extract() { return null; } };

function tokens(s: string) {
  return new Set(s.toLowerCase().split(/[^a-z0-9ऀ-ॿ]+/).filter((t) => t.length > 2));
}

/** Heuristic: same bus + time proximity + word overlap. */
export const heuristicDuplicateDetector: DuplicateDetector = {
  async similarity(a, b) {
    if (a.bus_id !== b.bus_id) return 0;
    const hours = Math.abs(new Date(a.incident_at).getTime() - new Date(b.incident_at).getTime()) / 3600_000;
    const time = Math.max(0, 1 - hours / 6);
    const ta = tokens(`${a.location} ${a.description}`);
    const tb = tokens(`${b.location} ${b.description}`);
    const inter = [...ta].filter((t) => tb.has(t)).length;
    const jaccard = inter / Math.max(1, new Set([...ta, ...tb]).size);
    return Math.round((0.65 * time + 0.35 * jaccard) * 100) / 100;
  },
};

const noopClassifier: EvidenceClassifier = {
  async classify() { return { needsRedaction: true, suggested: [], unsafe: false }; },
};

const templateSummarizer: ComplaintSummarizer = {
  async summarize(reports) {
    return reports.map((r) => `${r.tracking_id}: ${r.public_summary ?? r.description}`).join("\n");
  },
};

export function getAiProviders() {
  return {
    ocr: noopOcr,
    news: noopNews,
    duplicates: heuristicDuplicateDetector,
    classifier: noopClassifier,
    summarizer: templateSummarizer,
  };
}

/** Utility for OCR providers: keep only syntactically valid plates. */
export function cleanOcrCandidates(raw: string[]): string[] {
  return [...new Set(raw.map(normalizeRegistration).filter(isValidRegistration))];
}
