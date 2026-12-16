/**
 * Violation categories and internal prioritisation weights.
 * Weights are used ONLY to order moderator review and potential escalation.
 * They never represent a finding of guilt. Override via the
 * `violation_types.weight` column in live mode.
 */
export const VIOLATION_CODES = [
  "overspeeding",
  "dangerous_overtaking",
  "wrong_side",
  "signal_jumping",
  "overloading",
  "phone_use",
  "sudden_braking",
  "unsafe_stopping",
  "lane_changes",
  "reckless",
  "accident",
  "other",
] as const;

export type ViolationCode = (typeof VIOLATION_CODES)[number];

export interface ViolationConfig {
  code: ViolationCode;
  en: string;
  hi: string;
  weight: number;
}

export const VIOLATIONS: ViolationConfig[] = [
  { code: "overspeeding", en: "Overspeeding", hi: "तेज़ रफ़्तार", weight: 4 },
  { code: "dangerous_overtaking", en: "Dangerous overtaking", hi: "ख़तरनाक ओवरटेकिंग", weight: 5 },
  { code: "wrong_side", en: "Wrong-side driving", hi: "ग़लत दिशा में ड्राइविंग", weight: 5 },
  { code: "signal_jumping", en: "Signal jumping", hi: "सिग्नल तोड़ना", weight: 3 },
  { code: "overloading", en: "Overloading", hi: "ओवरलोडिंग", weight: 3 },
  { code: "phone_use", en: "Driving while using a phone", hi: "ड्राइविंग के दौरान फ़ोन", weight: 4 },
  { code: "sudden_braking", en: "Sudden or dangerous braking", hi: "अचानक/ख़तरनाक ब्रेक", weight: 2 },
  { code: "unsafe_stopping", en: "Unsafe stopping", hi: "असुरक्षित रुकना", weight: 2 },
  { code: "lane_changes", en: "Dangerous lane changes", hi: "ख़तरनाक लेन बदलना", weight: 3 },
  { code: "reckless", en: "Reckless driving", hi: "लापरवाह ड्राइविंग", weight: 5 },
  { code: "accident", en: "Accident involvement", hi: "दुर्घटना में शामिल", weight: 8 },
  { code: "other", en: "Other", hi: "अन्य", weight: 1 },
];

const byCode = new Map(VIOLATIONS.map((v) => [v.code, v]));

export function getViolation(code: string): ViolationConfig | undefined {
  return byCode.get(code as ViolationCode);
}

export function violationName(code: string, locale: "en" | "hi" = "en"): string {
  const v = getViolation(code);
  return v ? v[locale] : code;
}
