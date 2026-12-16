/* Original LAGAAM illustrations: desert dusk, fort, camel, horn, scooter, award. */

export function DesertDusk({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 640" preserveAspectRatio="xMidYMax slice" aria-hidden className={className}>
      <defs>
        <linearGradient id="dusk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E1B4B" />
          <stop offset="0.45" stopColor="#7C2D12" />
          <stop offset="0.75" stopColor="#EA580C" />
          <stop offset="1" stopColor="#FBBF24" />
        </linearGradient>
        <linearGradient id="dusk-road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#292524" />
          <stop offset="1" stopColor="#0C0A09" />
        </linearGradient>
      </defs>
      <rect width="1200" height="640" fill="url(#dusk-sky)" />
      {/* stars */}
      {[[90, 40], [220, 90], [380, 30], [520, 70], [700, 36], [860, 82], [1010, 44], [1130, 100], [300, 150], [960, 150]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#FEF3C7" opacity="0.8" />
      ))}
      {/* sun */}
      <circle cx="860" cy="400" r="120" fill="#FDE047" opacity="0.9" />
      <circle cx="860" cy="400" r="160" fill="#FDE047" opacity="0.15" />
      {/* hill fort silhouette */}
      <path
        d="M560 420 L600 360 L640 340 L700 330 L760 300 L840 290 L920 300 L980 330 L1040 340 L1100 380 L1200 400 V470 H560 Z"
        fill="#7C2D12"
        opacity="0.85"
      />
      <path
        d="M690 330 V280 h10 v-8 h10 v8 h10 v-8 h10 v8 h10 v-8 h10 v8 h10 V250 h14 v-10 h8 v10 h14 V300 h20 V262 h10 v-8 h10 v8 h10 v-8 h10 v8 h10 V230 q14 -26 28 0 V262 h10 v-8 h10 v8 h10 v-8 h10 v8 h10 V300 h20 V268 h14 v-10 h8 v10 h14 V320 h10 v-8 h10 v8 h10 V330 Z"
        fill="#431407"
      />
      {/* chhatri domes */}
      <path d="M612 352 q14 -30 28 0 z M606 352 h40 v4 h-40z M612 356 v14 M640 356 v14" fill="#431407" stroke="#431407" strokeWidth="3" />
      <path d="M1060 356 q16 -34 32 0 z M1054 356 h44 v4 h-44z M1060 360 v16 M1092 360 v16" fill="#431407" stroke="#431407" strokeWidth="3" />
      {/* far dunes */}
      <path d="M0 470 Q160 410 330 450 T680 440 T1000 452 T1200 430 V640 H0 Z" fill="#B45309" />
      {/* camel caravan */}
      <g fill="#291007" transform="translate(150 404) scale(0.9)">
        <Camel />
      </g>
      <g fill="#291007" transform="translate(250 418) scale(0.7)">
        <Camel />
      </g>
      {/* khejri tree */}
      <g transform="translate(470 392)" fill="#291007">
        <rect x="18" y="20" width="6" height="46" />
        <ellipse cx="21" cy="18" rx="34" ry="14" />
        <ellipse cx="6" cy="28" rx="16" ry="7" />
      </g>
      {/* near dunes */}
      <path d="M0 520 Q200 470 420 505 T820 500 T1200 490 V640 H0 Z" fill="#92400E" />
      {/* road */}
      <path d="M520 640 L585 500 L615 500 L680 640 Z" fill="url(#dusk-road)" transform="translate(0 0) scale(1 1)" />
      <path d="M200 640 L560 500 L640 500 L1000 640 Z" fill="url(#dusk-road)" />
      {[0, 1, 2, 3, 4].map((i) => {
        const y = 510 + i * 26 + i * i * 3;
        const h = 8 + i * 4;
        const w = 3 + i * 2;
        return <rect key={i} x={600 - w / 2} y={y} width={w} height={h} fill="#FACC15" />;
      })}
      {/* milestone */}
      <g transform="translate(300 560)">
        <path d="M0 50 V14 Q0 0 14 0 h12 Q40 0 40 14 V50 Z" fill="#F5F5F4" stroke="#141414" strokeWidth="3" />
        <path d="M0 18 Q0 0 14 0 h12 Q40 0 40 18 Z" fill="#FACC15" stroke="#141414" strokeWidth="3" />
        <text x="20" y="38" textAnchor="middle" fontSize="9" fontWeight="700" fill="#141414" fontFamily="var(--font-plex-mono), monospace">0 km</text>
      </g>
    </svg>
  );
}

export function Camel() {
  return (
    <path d="M10 60 L14 30 Q14 22 22 20 Q30 6 42 14 Q50 2 60 12 Q66 18 72 20 L78 8 Q80 0 88 2 L98 6 L96 12 L90 12 L86 30 Q84 38 76 38 L74 60 L70 60 L68 40 L30 40 L26 60 L22 60 L22 42 Q18 42 16 46 L14 60 Z" />
  );
}

export function HornArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 160" aria-hidden className={className}>
      {/* sound waves */}
      <path d="M170 50 q18 30 0 60" fill="none" stroke="#141414" strokeWidth="6" strokeLinecap="round" />
      <path d="M188 34 q30 46 0 92" fill="none" stroke="#141414" strokeWidth="6" strokeLinecap="round" />
      <path d="M206 20 q40 60 0 120" fill="none" stroke="#141414" strokeWidth="6" strokeLinecap="round" opacity="0.5" />
      {/* bulb */}
      <ellipse cx="40" cy="80" rx="30" ry="34" fill="#DC2626" stroke="#141414" strokeWidth="5" />
      <path d="M26 64 q8 -10 18 -6" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.6" />
      {/* tube */}
      <rect x="66" y="70" width="40" height="20" rx="4" fill="#FACC15" stroke="#141414" strokeWidth="5" />
      {/* trumpet */}
      <path d="M104 72 L160 40 Q168 80 160 120 L104 88 Z" fill="#FACC15" stroke="#141414" strokeWidth="5" strokeLinejoin="round" />
      <ellipse cx="160" cy="80" rx="10" ry="40" fill="#EAB308" stroke="#141414" strokeWidth="5" />
      {/* tassel */}
      <path d="M86 90 v26 M80 112 l6 10 l6 -10" stroke="#DC2626" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function ScooterArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden className={className}>
      <circle cx="34" cy="92" r="18" fill="#141414" />
      <circle cx="34" cy="92" r="7" fill="#A3A3A3" />
      <circle cx="126" cy="92" r="18" fill="#141414" />
      <circle cx="126" cy="92" r="7" fill="#A3A3A3" />
      <path d="M20 84 Q22 60 50 58 L96 58 Q104 58 108 66 L120 84 Z" fill="#16A34A" stroke="#141414" strokeWidth="4" strokeLinejoin="round" />
      <path d="M108 66 L118 24 L134 22" fill="none" stroke="#141414" strokeWidth="6" strokeLinecap="round" />
      <rect x="44" y="46" width="40" height="12" rx="6" fill="#141414" />
      {/* rider */}
      <path d="M64 46 L74 14 L92 20 L104 40" fill="none" stroke="#141414" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="78" cy="8" r="12" fill="#FACC15" stroke="#141414" strokeWidth="4" />
      <path d="M68 6 h20" stroke="#141414" strokeWidth="4" />
    </svg>
  );
}

export function AwardArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 140" aria-hidden className={className}>
      <path d="M36 80 L22 136 L44 124 L56 140 L64 86 Z" fill="#DC2626" stroke="#141414" strokeWidth="4" strokeLinejoin="round" />
      <path d="M84 80 L98 136 L76 124 L64 140 L56 86 Z" fill="#B91C1C" stroke="#141414" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="60" cy="56" r="46" fill="#FACC15" stroke="#141414" strokeWidth="5" />
      <circle cx="60" cy="56" r="34" fill="none" stroke="#141414" strokeWidth="3" strokeDasharray="5 5" />
      <path d="M44 62 l10 -24 l12 0 l10 24 z" fill="#141414" />
      <path d="M52 50 h16" stroke="#FACC15" strokeWidth="3" />
      <text x="60" y="84" textAnchor="middle" fontSize="11" fontWeight="800" fill="#141414" fontFamily="var(--font-space-grotesk), sans-serif">!</text>
    </svg>
  );
}

export function BandhaniBorder({ className, color = "#FACC15" }: { className?: string; color?: string }) {
  return (
    <svg aria-hidden className={className} preserveAspectRatio="none" viewBox="0 0 120 12">
      <defs>
        <pattern id={`bandhani-${color.slice(1)}`} width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="2.2" fill={color} />
          <circle cx="0" cy="0" r="1.2" fill={color} />
          <circle cx="12" cy="0" r="1.2" fill={color} />
          <circle cx="0" cy="12" r="1.2" fill={color} />
          <circle cx="12" cy="12" r="1.2" fill={color} />
        </pattern>
      </defs>
      <rect width="120" height="12" fill={`url(#bandhani-${color.slice(1)})`} />
    </svg>
  );
}
