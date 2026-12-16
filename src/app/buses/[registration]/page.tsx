import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";
import { getBackend } from "@/lib/data";
import { getBusProfile } from "@/lib/services/public";
import { busTypeName } from "@/lib/config/bus-types";
import { districtName } from "@/lib/config/districts";
import { violationName } from "@/lib/config/violations";
import { formatDateTime } from "@/lib/time";
import { formatRegistration, normalizeRegistration } from "@/lib/registration";
import { withBase } from "@/lib/utils";
import { NumberPlate } from "@/components/ui/number-plate";
import { Button } from "@/components/ui/button";
import { Card, DemoTag, Notice, Tag } from "@/components/ui/card";
import { CorrectionForm } from "@/components/buses/correction-form";

export async function generateMetadata({ params }: PageProps<"/buses/[registration]">): Promise<Metadata> {
  const { registration } = await params;
  return { title: formatRegistration(registration), robots: { index: false } };
}

export default async function BusPage({ params }: PageProps<"/buses/[registration]">) {
  const { t, locale } = await getDictionary();
  const { registration } = await params;
  const reg = normalizeRegistration(decodeURIComponent(registration));
  const { db } = await getBackend();
  const bus = await getBusProfile(db, reg);

  // Buses with no reviewed report are not publicly profiled.
  if (!bus || bus.reviewed_reports === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <NumberPlate registration={reg} size="xl" />
        <h1 className="mt-8 text-3xl font-bold">{t.bus.notFound}</h1>
        <p className="mt-2 text-muted">{t.bus.notFoundHint}</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild><Link href={`/report?registration=${reg}`}>{t.bus.reportThis}</Link></Button>
          <Button asChild variant="outline"><Link href="/buses">{t.nav.registry}</Link></Button>
        </div>
      </div>
    );
  }

  const maxCount = Math.max(1, ...bus.violation_breakdown.map((v) => v.count));
  const evidence = bus.timeline.flatMap((r) => r.evidence.map((e) => ({ ...e, tracking: r.tracking_id })));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col gap-6 border-b-2 border-ink pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Tag>{busTypeName(bus.bus_type, locale)}</Tag>
            {bus.is_demo && <DemoTag label={t.common.demo} />}
          </div>
          <h1 className="mt-4"><NumberPlate registration={bus.registration} size="xl" /></h1>
          <p className="mt-4 text-xl font-semibold">{bus.operator ?? <span className="text-muted">{t.common.operatorUnknown}</span>}</p>
        </div>
        <Button asChild size="lg"><Link href={`/report?registration=${bus.registration}`}>{t.bus.reportThis}</Link></Button>
      </div>

      <Notice className="mt-6">{t.common.allegation}</Notice>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-5"><dt className="text-sm text-muted">{t.bus.totalReports}</dt><dd className="font-display text-4xl font-bold">{bus.total_reports}</dd></Card>
        <Card className="border-ink bg-signal p-5"><dt className="text-sm">{t.bus.reviewedReports}</dt><dd className="font-display text-4xl font-bold">{bus.reviewed_reports}</dd></Card>
        <Card className="p-5"><dt className="text-sm text-muted">{t.bus.districts}</dt><dd className="mt-2 font-semibold">{bus.districts.map((d) => districtName(d, locale)).join(", ")}</dd></Card>
        <Card className="p-5"><dt className="text-sm text-muted">{t.bus.official}</dt><dd className="mt-2 font-semibold">{t.bus.ack[bus.official_ack_status]}</dd>{bus.official_ack_note && <dd className="mt-1 text-xs text-muted">{bus.official_ack_note}</dd>}</Card>
      </dl>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.6fr]">
        <section aria-labelledby="breakdown-h">
          <h2 id="breakdown-h" className="text-2xl font-bold">{t.bus.breakdown}</h2>
          <ul className="mt-4 space-y-3">
            {bus.violation_breakdown.map((v) => (
              <li key={v.code}>
                <div className="flex justify-between text-sm font-semibold"><span>{violationName(v.code, locale)}</span><span>{v.count}</span></div>
                <div className="mt-1 h-3 rounded-full bg-line" aria-hidden>
                  <div className="h-3 rounded-full bg-ink" style={{ width: `${(v.count / maxCount) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          {evidence.length > 0 && (
            <div className="mt-10">
              <h2 className="text-2xl font-bold">{t.bus.evidence}</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {evidence.map((e) => (
                  <li key={e.id} className="overflow-hidden rounded-lg border-2 border-line">
                    {e.kind === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={withBase(`/api/evidence/${e.id}`)} alt={`Moderated evidence for report ${e.tracking}`} className="aspect-video w-full object-cover" loading="lazy" />
                    ) : (
                      <video src={withBase(`/api/evidence/${e.id}`)} controls preload="metadata" className="aspect-video w-full bg-ink" aria-label={`Moderated video evidence for report ${e.tracking}`} />
                    )}
                    <p className="p-2 font-mono text-xs">{e.tracking}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section aria-labelledby="timeline-h">
          <h2 id="timeline-h" className="text-2xl font-bold">{t.bus.timeline}</h2>
          {bus.timeline.length ? (
            <ol className="mt-4 space-y-4 border-l-4 border-ink pl-5">
              {bus.timeline.map((r) => (
                <li key={r.tracking_id} className="relative">
                  <span aria-hidden className="absolute -left-[30px] top-5 size-4 rounded-full border-4 border-ink bg-signal" />
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <time dateTime={r.incident_at} className="font-semibold">{formatDateTime(r.incident_at, locale)}</time>
                      <span className="text-muted">· {r.location}, {districtName(r.district, locale)}</span>
                      {r.is_demo && <DemoTag label={t.common.demo} />}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.violations.map((v) => <Tag key={v} tone="red">{violationName(v, locale)}</Tag>)}
                    </div>
                    {r.summary && <p className="mt-3 text-sm leading-relaxed">{r.summary}</p>}
                    <p className="mt-3 text-xs text-muted">
                      {t.bus.reportedBy}: {r.reporter_label || t.bus.anonymous} · <span className="font-mono">{r.tracking_id}</span>
                    </p>
                  </Card>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-muted">{t.bus.noTimeline}</p>
          )}
        </section>
      </div>

      <section aria-labelledby="corr-h" className="mt-14 rounded-[var(--radius-card)] border-2 border-ink bg-card p-5 sm:p-8">
        <h2 id="corr-h" className="text-2xl font-bold">{t.bus.correctionTitle}</h2>
        <p className="mt-1 text-sm text-muted">{t.bus.correctionSub}</p>
        <div className="mt-6"><CorrectionForm registration={bus.registration} defaultKind="operator_response" /></div>
      </section>
    </div>
  );
}
