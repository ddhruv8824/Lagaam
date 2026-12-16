import { useId } from "react";
import type { BusType } from "@/lib/config/bus-types";
import { formatRegistration } from "@/lib/registration";
import { cn } from "@/lib/utils";

/**
 * Original illustrated front view of a Rajasthan highway bus, drawn for LAGAAM.
 * Livery is derived from the registration so every bus looks a little different.
 * This is an illustration, never a photo of the reported vehicle.
 */
const LIVERIES: Record<BusType | "default", [string, string, string][]> = {
  // [body, band, trim]
  school: [["#FACC15", "#141414", "#B45309"]],
  rsrtc: [["#E7E5E4", "#1D4ED8", "#DC2626"], ["#F5F5F4", "#0F766E", "#F59E0B"]],
  sleeper: [["#7F1D1D", "#F59E0B", "#FDE68A"], ["#1E3A8A", "#F472B6", "#FDE68A"], ["#4C1D95", "#F97316", "#FEF3C7"], ["#14532D", "#FACC15", "#FEF9C3"]],
  private: [["#DC2626", "#FACC15", "#FFF7ED"], ["#EA580C", "#1E3A8A", "#FFEDD5"], ["#0E7490", "#F59E0B", "#ECFEFF"], ["#BE185D", "#FACC15", "#FDF2F8"]],
  other: [["#57534E", "#FACC15", "#F5F5F4"]],
  default: [["#DC2626", "#FACC15", "#FFF7ED"]],
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function liveryFor(registration: string, busType?: BusType) {
  const set = LIVERIES[busType ?? "default"] ?? LIVERIES.default;
  return set[hash(registration) % set.length];
}

export function BusArt({
  registration,
  busType,
  led,
  slogan = true,
  lightsOn = false,
  className,
  title,
}: {
  registration: string;
  busType?: BusType;
  led?: string;
  slogan?: boolean;
  lightsOn?: boolean;
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const [body, band, trim] = liveryFor(registration, busType);
  const plate = formatRegistration(registration);
  const ledText = (led ?? (busType === "school" ? "SCHOOL BUS" : busType === "rsrtc" ? "RAJASTHAN ROADWAYS" : "JAIPUR · JODHPUR")).toUpperCase();
  return (
    <svg viewBox="0 0 220 240" role="img" aria-label={title ?? `Illustration of bus ${plate}`} className={cn("block", className)}>
      <title>{title ?? `Illustration of bus ${plate}`}</title>
      <defs>
        <linearGradient id={`glass${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#334155" />
          <stop offset="1" stopColor="#0F172A" />
        </linearGradient>
        <pattern id={`chev${uid}`} width="16" height="14" patternUnits="userSpaceOnUse">
          <rect width="16" height="14" fill={band} />
          <path d="M0 14 L8 2 L16 14" fill="none" stroke={trim} strokeWidth="3" />
          <circle cx="8" cy="11" r="1.6" fill="#DC2626" />
        </pattern>
        <radialGradient id={`beam${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FEF9C3" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FEF9C3" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* mirrors */}
      <path d="M28 70 C10 70 6 82 8 100" fill="none" stroke="#141414" strokeWidth="4" strokeLinecap="round" />
      <rect x="2" y="96" width="12" height="26" rx="4" fill="#141414" />
      <path d="M192 70 C210 70 214 82 212 100" fill="none" stroke="#141414" strokeWidth="4" strokeLinecap="round" />
      <rect x="206" y="96" width="12" height="26" rx="4" fill="#141414" />

      {/* wheels */}
      <rect x="34" y="208" width="30" height="28" rx="6" fill="#141414" />
      <rect x="156" y="208" width="30" height="28" rx="6" fill="#141414" />

      {/* body */}
      <rect x="24" y="14" width="172" height="204" rx="22" fill={body} stroke="#141414" strokeWidth="4" />
      {/* roof marker lamps */}
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={70 + i * 20} cy="12" r="4" fill="#F59E0B" stroke="#141414" strokeWidth="2" />
      ))}

      {/* LED destination board */}
      <rect x="38" y="24" width="144" height="26" rx="4" fill="#0A0A0A" stroke="#141414" strokeWidth="2" />
      <text x="110" y="42" textAnchor="middle" fontFamily="var(--font-plex-mono), monospace" fontWeight="600" fontSize={ledText.length > 14 ? 10 : 13} fill="#FBBF24" letterSpacing="1.2" textLength={ledText.length > 16 ? 132 : undefined} lengthAdjust="spacingAndGlyphs">
        {ledText}
      </text>

      {/* windscreen */}
      <path d="M36 58 H106 V124 H40 Q36 124 36 120 Z" fill={`url(#glass${uid})`} stroke="#141414" strokeWidth="3" />
      <path d="M114 58 H184 V120 Q184 124 180 124 H114 Z" fill={`url(#glass${uid})`} stroke="#141414" strokeWidth="3" />
      <path d="M46 64 L70 64 L48 104 Z" fill="#FFFFFF" opacity="0.18" />
      <path d="M124 64 L144 64 L126 98 Z" fill="#FFFFFF" opacity="0.14" />
      {/* dashboard garland (genda phool) */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
        <circle key={i} cx={44 + i * 11} cy={118 - Math.sin((i / 12) * Math.PI) * 6} r="3.4" fill={i % 2 ? "#F97316" : "#FACC15"} />
      ))}
      {/* wipers */}
      <path d="M60 122 L92 92" stroke="#141414" strokeWidth="3" strokeLinecap="round" />
      <path d="M140 122 L172 92" stroke="#141414" strokeWidth="3" strokeLinecap="round" />

      {/* truck-art chevron band */}
      <rect x="26" y="130" width="168" height="18" fill={`url(#chev${uid})`} stroke="#141414" strokeWidth="2" />

      {/* headlights */}
      {lightsOn && (
        <>
          <circle cx="54" cy="170" r="30" fill={`url(#beam${uid})`} />
          <circle cx="166" cy="170" r="30" fill={`url(#beam${uid})`} />
        </>
      )}
      <circle cx="54" cy="170" r="13" fill="#FEF9C3" stroke="#141414" strokeWidth="3" />
      <circle cx="54" cy="170" r="5" fill="#FDE047" />
      <circle cx="166" cy="170" r="13" fill="#FEF9C3" stroke="#141414" strokeWidth="3" />
      <circle cx="166" cy="170" r="5" fill="#FDE047" />
      <rect x="70" y="160" width="80" height="6" rx="2" fill={trim} stroke="#141414" strokeWidth="1.5" />
      {/* tassels */}
      <path d="M34 150 v12 M40 150 v10 M180 150 v12 M186 150 v10" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />

      {/* number plate */}
      <rect x="64" y="172" width="92" height="20" rx="3" fill="#FFFFFF" stroke="#141414" strokeWidth="2.5" />
      <text x="110" y="187" textAnchor="middle" fontFamily="var(--font-plex-mono), monospace" fontWeight="600" fontSize="12" fill="#141414" textLength={plate.length > 11 ? 84 : undefined} lengthAdjust="spacingAndGlyphs">
        {plate}
      </text>

      {/* bumper with slogan */}
      <rect x="24" y="198" width="172" height="18" rx="6" fill="#141414" />
      {slogan && (
        <text x="110" y="211" textAnchor="middle" fontFamily="var(--font-space-grotesk), sans-serif" fontWeight="700" fontSize="9" fill={band === "#141414" ? "#FACC15" : band} letterSpacing="1.5">
          HORN OK PLEASE · धीरे चलें
        </text>
      )}
    </svg>
  );
}
