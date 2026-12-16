import { ExternalLink, MapPin } from "lucide-react";
import type { PublicAccident } from "@/lib/types";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { Card, DemoTag, Tag } from "@/components/ui/card";
import { districtName } from "@/lib/config/districts";
import { formatDateTime } from "@/lib/time";

const verificationTone = {
  unverified: "neutral",
  source_verified: "yellow",
  officially_confirmed: "green",
  disputed: "red",
} as const;

export function IncidentCard({ a, t, locale, compact = false }: { a: PublicAccident; t: Dictionary; locale: Locale; compact?: boolean }) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Tag tone={a.incident_type === "accident" ? "red" : "neutral"}>{t.incidents.types[a.incident_type]}</Tag>
        <Tag tone={verificationTone[a.verification]}>{t.incidents.verification[a.verification]}</Tag>
        {a.is_demo && <DemoTag label={t.common.demo} />}
      </div>
      <h3 className="mt-3 text-lg font-bold leading-snug">{a.title}</h3>
      <p className="mt-2 flex items-start gap-1.5 text-sm text-muted">
        <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{a.location}, {districtName(a.district, locale)}</span>
      </p>
      <p className="mt-0.5 pl-[22px] text-sm font-medium">
        <time dateTime={a.occurred_at}>{formatDateTime(a.occurred_at, locale)}</time>
      </p>
      {!compact && <p className="mt-3 text-sm leading-relaxed">{a.description}</p>}
      {a.casualties && (
        <p className="mt-3 rounded-md bg-neutral-100 px-3 py-2 text-sm">
          <strong>{t.incidents.casualties}:</strong>{" "}
          {a.casualties.deaths !== null && `${a.casualties.deaths} ${t.incidents.deaths}`}
          {a.casualties.deaths !== null && a.casualties.injuries !== null && ", "}
          {a.casualties.injuries !== null && `${a.casualties.injuries} ${t.incidents.injuries}`}{" "}
          <span className="text-muted">({t.incidents.reportedBy} {a.casualties.source.publisher})</span>
        </p>
      )}
      {a.sources.length > 0 && (
        <div className="mt-auto pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {t.incidents.sources} ({a.sources.length})
          </p>
          <ul className="mt-1 space-y-1">
            {(compact ? a.sources.slice(0, 1) : a.sources).map((s) => (
              <li key={s.id}>
                <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-sm font-medium underline decoration-line underline-offset-4 hover:decoration-ink">
                  {s.publisher}
                  <ExternalLink className="size-3.5" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
