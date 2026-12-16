import type { ComplaintFiled, GoodDeedCode, Involvement } from "../types";
import type { ViolationCode } from "./violations";

type L = { en: string; hi: string };

export const INVOLVEMENT: Record<Involvement, L> = {
  witness: { en: "Witness report", hi: "प्रत्यक्षदर्शी रिपोर्ट" },
  affected: { en: "Reported by the person affected", hi: "प्रभावित व्यक्ति की रिपोर्ट" },
};

export const COMPLAINT_FILED: Record<ComplaintFiled, L> = {
  police: { en: "Police complaint filed", hi: "पुलिस शिकायत दर्ज" },
  rto: { en: "RTO complaint filed", hi: "RTO शिकायत दर्ज" },
  settled: { en: "Settled outside", hi: "आपस में सुलझा" },
  none: { en: "No complaint filed", hi: "कोई शिकायत नहीं" },
  unknown: { en: "Complaint status unknown", hi: "शिकायत की स्थिति अज्ञात" },
};

/**
 * Playful category nicknames (original to LAGAAM). They describe the REPORTED
 * category, never a finding about a driver.
 */
export const NICKNAMES: Record<ViolationCode, string> = {
  overspeeding: "Speed Sultan",
  dangerous_overtaking: "Overtake Baadshah",
  wrong_side: "Ulti Disha Ustad",
  signal_jumping: "Lal Batti Langhan",
  overloading: "Chhat Sawari Sardar",
  phone_use: "Phone Pe Pilot",
  sudden_braking: "Brake Bhookamp",
  unsafe_stopping: "Beech Sadak Stop",
  lane_changes: "Lane Ladaaku",
  reckless: "Belagaam Bahadur",
  accident: "Takkar Express",
  other: "Aur Bhi Kuch",
};

/** Categories shown as dark "serious" tags. */
export const SERIOUS: ViolationCode[] = ["accident", "phone_use", "wrong_side"];

export const GOOD_DEED_LABELS: Record<GoodDeedCode, L> = {
  safe_driving: { en: "Drove safely and calmly", hi: "सुरक्षित और शांत ड्राइविंग" },
  waited_for_passenger: { en: "Waited for a running passenger", hi: "दौड़ते यात्री के लिए रुके" },
  helped_elderly: { en: "Helped elderly or disabled passengers", hi: "बुज़ुर्ग/दिव्यांग यात्रियों की मदद" },
  kind_to_students: { en: "Kind to students", hi: "छात्रों से अच्छा व्यवहार" },
  stopped_properly: { en: "Stopped properly at the stop", hi: "स्टॉप पर ठीक से रुके" },
  helped_at_accident: { en: "Helped at an accident", hi: "दुर्घटना में मदद की" },
  returned_lost_item: { en: "Returned a lost item", hi: "खोया सामान लौटाया" },
  polite_crew: { en: "Polite, helpful crew", hi: "विनम्र, मददगार स्टाफ़" },
};

export function label(map: Record<string, L>, key: string, locale: "en" | "hi" = "en") {
  return map[key]?.[locale] ?? key;
}
