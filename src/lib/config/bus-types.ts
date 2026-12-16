export const BUS_TYPES = ["private", "sleeper", "rsrtc", "school", "other"] as const;
export type BusType = (typeof BUS_TYPES)[number];

export const BUS_TYPE_LABELS: Record<BusType, { en: string; hi: string }> = {
  private: { en: "Private bus", hi: "प्राइवेट बस" },
  sleeper: { en: "Sleeper bus", hi: "स्लीपर बस" },
  rsrtc: { en: "Rajasthan Roadways (RSRTC)", hi: "राजस्थान रोडवेज़ (RSRTC)" },
  school: { en: "School bus", hi: "स्कूल बस" },
  other: { en: "Other", hi: "अन्य" },
};

export function busTypeName(t: string, locale: "en" | "hi" = "en") {
  return BUS_TYPE_LABELS[t as BusType]?.[locale] ?? t;
}
