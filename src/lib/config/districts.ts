/**
 * Configurable district dataset. Stored once here (and mirrored in the
 * `districts` table) so no other module hardcodes district names.
 *
 * NOTE: Rajasthan has reorganised districts several times (2023 additions,
 * 2024 reversals). Verify the complete, current list against the Revenue
 * Department notification before production launch.
 */
export interface DistrictConfig {
  code: string;
  en: string;
  hi: string;
  division: string;
}

export const DISTRICTS: DistrictConfig[] = [
  { code: "AJM", en: "Ajmer", hi: "अजमेर", division: "Ajmer" },
  { code: "ALW", en: "Alwar", hi: "अलवर", division: "Jaipur" },
  { code: "BAN", en: "Banswara", hi: "बांसवाड़ा", division: "Udaipur" },
  { code: "BAR", en: "Baran", hi: "बारां", division: "Kota" },
  { code: "BMR", en: "Barmer", hi: "बाड़मेर", division: "Jodhpur" },
  { code: "BHA", en: "Bharatpur", hi: "भरतपुर", division: "Bharatpur" },
  { code: "BHI", en: "Bhilwara", hi: "भीलवाड़ा", division: "Ajmer" },
  { code: "BIK", en: "Bikaner", hi: "बीकानेर", division: "Bikaner" },
  { code: "BUN", en: "Bundi", hi: "बूंदी", division: "Kota" },
  { code: "CHI", en: "Chittorgarh", hi: "चित्तौड़गढ़", division: "Udaipur" },
  { code: "CHU", en: "Churu", hi: "चूरू", division: "Bikaner" },
  { code: "DAU", en: "Dausa", hi: "दौसा", division: "Jaipur" },
  { code: "DHO", en: "Dholpur", hi: "धौलपुर", division: "Bharatpur" },
  { code: "DUN", en: "Dungarpur", hi: "डूंगरपुर", division: "Udaipur" },
  { code: "HAN", en: "Hanumangarh", hi: "हनुमानगढ़", division: "Bikaner" },
  { code: "JAI", en: "Jaipur", hi: "जयपुर", division: "Jaipur" },
  { code: "JSL", en: "Jaisalmer", hi: "जैसलमेर", division: "Jodhpur" },
  { code: "JAL", en: "Jalore", hi: "जालोर", division: "Jodhpur" },
  { code: "JHA", en: "Jhalawar", hi: "झालावाड़", division: "Kota" },
  { code: "JHU", en: "Jhunjhunu", hi: "झुंझुनूं", division: "Jaipur" },
  { code: "JOD", en: "Jodhpur", hi: "जोधपुर", division: "Jodhpur" },
  { code: "KAR", en: "Karauli", hi: "करौली", division: "Bharatpur" },
  { code: "KOT", en: "Kota", hi: "कोटा", division: "Kota" },
  { code: "NAG", en: "Nagaur", hi: "नागौर", division: "Ajmer" },
  { code: "PAL", en: "Pali", hi: "पाली", division: "Jodhpur" },
  { code: "PRA", en: "Pratapgarh", hi: "प्रतापगढ़", division: "Udaipur" },
  { code: "RAJ", en: "Rajsamand", hi: "राजसमंद", division: "Udaipur" },
  { code: "SAW", en: "Sawai Madhopur", hi: "सवाई माधोपुर", division: "Bharatpur" },
  { code: "SIK", en: "Sikar", hi: "सीकर", division: "Jaipur" },
  { code: "SIR", en: "Sirohi", hi: "सिरोही", division: "Jodhpur" },
  { code: "SGN", en: "Sri Ganganagar", hi: "श्रीगंगानगर", division: "Bikaner" },
  { code: "TON", en: "Tonk", hi: "टोंक", division: "Ajmer" },
  { code: "UDA", en: "Udaipur", hi: "उदयपुर", division: "Udaipur" },
  { code: "BAL", en: "Balotra", hi: "बालोतरा", division: "Jodhpur" },
  { code: "BEA", en: "Beawar", hi: "ब्यावर", division: "Ajmer" },
  { code: "DEE", en: "Deeg", hi: "डीग", division: "Bharatpur" },
  { code: "DID", en: "Didwana-Kuchaman", hi: "डीडवाना-कुचामन", division: "Ajmer" },
  { code: "KHB", en: "Khairthal-Tijara", hi: "खैरथल-तिजारा", division: "Jaipur" },
  { code: "KOP", en: "Kotputli-Behror", hi: "कोटपूतली-बहरोड़", division: "Jaipur" },
  { code: "PHA", en: "Phalodi", hi: "फलोदी", division: "Jodhpur" },
  { code: "SAL", en: "Salumbar", hi: "सलूम्बर", division: "Udaipur" },
].sort((a, b) => a.en.localeCompare(b.en));

const byCode = new Map(DISTRICTS.map((d) => [d.code, d]));

export function getDistrict(code: string | null | undefined): DistrictConfig | undefined {
  return code ? byCode.get(code) : undefined;
}

export function isDistrictCode(code: string): boolean {
  return byCode.has(code);
}

export function districtName(code: string | null | undefined, locale: "en" | "hi" = "en"): string {
  const d = getDistrict(code);
  if (!d) return code ?? "—";
  return locale === "hi" ? d.hi : d.en;
}

export const DISTRICT_CODES = DISTRICTS.map((d) => d.code) as [string, ...string[]];
