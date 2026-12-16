import Link from "next/link";
import { ArrowRight, BadgeCheck, ExternalLink, FileWarning, Heart, MapPin, Newspaper, Trophy } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import type { EscalationChip, HomeBus, HomeData, HomeTicket } from "@/lib/services/home";
import { isSerious } from "@/lib/services/home";
import { VIOLATIONS, violationName } from "@/lib/config/violations";
import { districtName } from "@/lib/config/districts";
import { busTypeName } from "@/lib/config/bus-types";
import { COMPLAINT_FILED, GOOD_DEED_LABELS, INVOLVEMENT, NICKNAMES, label } from "@/lib/config/labels";
import { formatRegistration } from "@/lib/registration";
import { formatDate } from "@/lib/time";
import { cn, withBase } from "@/lib/utils";
import { BusArt } from "@/components/art/bus-art";
import { AwardArt, BandhaniBorder, HornArt, ScooterArt } from "@/components/art/scenes";
import { DemoTag } from "@/components/ui/card";
import { ChunkyLink } from "./chunky";

type P = { t: Dictionary; locale: Locale };
const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
const num = (n: number, locale: Locale) => n.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN");

function SectionHead({ kicker, title, sub, dark, id, action }: { kicker?: string; title: string; sub?: string; dark?: boolean; id: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-2xl">
        {kicker && <p className={cn("font-mono text-xs font-semibold uppercase tracking-[0.2em]", dark ? "text-signal" : "text-danger")}>{kicker}</p>}
        <h2 id={id} className={cn("mt-1 text-3xl font-bold sm:text-4xl", dark && "text-white")}>{title}</h2>
        {sub && <p className={cn("mt-2 text-sm sm:text-base", dark ? "text-neutral-300" : "text-neutral-600")}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

function MoreLink({ href, children, dark }: { href: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-1 text-sm font-bold underline decoration-2 underline-offset-4", dark ? "text-signal" : "")}>
      {children} <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

/* ---------------- Escalation chip ---------------- */
export function EscalationTag({ e, t }: { e: EscalationChip; t: Dictionary }) {
  if (e.kind === "sent")
    return (
      <span className="inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-go px-2 py-1 text-left text-[11px] leading-tight font-bold text-white">
        <BadgeCheck className="size-3.5 shrink-0" aria-hidden />
        {e.daysToFollowUp > 0 ? fill(t.home.chipSent, { n: e.daysToFollowUp }) : t.home.chipSentDue}
      </span>
    );
  if (e.kind === "draft")
    return <span className="inline-flex items-center rounded-lg border-2 border-ink bg-signal px-2 py-1 text-left text-[11px] leading-tight font-bold text-ink">{t.home.chipDraft}</span>;
  return <span className="inline-flex items-center rounded-lg border-2 border-neutral-500 bg-neutral-800 px-2 py-1 text-left text-[11px] leading-tight font-bold text-neutral-300">{t.home.chipNone}</span>;
}

function BusVisual({ bus, className, lightsOn }: { bus: Pick<HomeBus, "registration" | "bus_type" | "photoId">; className?: string; lightsOn?: boolean }) {
  if (bus.photoId)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={withBase(`/api/evidence/${bus.photoId}`)} alt={`Moderated photo for bus ${formatRegistration(bus.registration)}`} className={cn("aspect-[4/3] w-full rounded-lg object-cover", className)} loading="lazy" />;
  return <BusArt registration={bus.registration} busType={bus.bus_type} lightsOn={lightsOn} className={className} />;
}

/* ---------------- Bus Adda board ---------------- */
export function BusAdda({ data, t, locale }: P & { data: HomeData }) {
  if (!data.adda.length) return null;
  return (
    <section aria-labelledby="adda-h" className="relative overflow-hidden bg-[#E8B07A] py-14">
      <div aria-hidden className="jaali absolute inset-0 opacity-30" />
      <div className="relative mx-auto max-w-6xl px-4">
        {/* the sign */}
        <div className="mx-auto max-w-3xl">
          <div className="relative rounded-t-[3rem] border-[4px] border-ink bg-[#C2410C] px-6 pb-4 pt-6 text-center shadow-[6px_6px_0_#141414]">
            <div className="mx-auto mb-3 h-3 max-w-xs overflow-hidden rounded-full bg-ink">
              <BandhaniBorder className="h-3 w-full" />
            </div>
            <p className="font-hindi text-lg font-bold text-signal">{t.home.addaHi}</p>
            <h2 id="adda-h" className="font-display text-3xl font-bold uppercase tracking-wide text-white sm:text-5xl">{t.home.addaTitle}</h2>
          </div>
          <div className="border-x-[4px] border-b-[4px] border-ink bg-signal px-4 py-2 text-center text-sm font-semibold text-ink shadow-[6px_6px_0_#141414]">
            {t.home.addaSub}
          </div>
        </div>

        <ol className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:thin] lg:grid lg:grid-cols-7 lg:gap-3 lg:overflow-visible" aria-label={t.home.addaTitle}>
          {data.adda.map((b, i) => (
            <li key={b.id} className="w-60 shrink-0 snap-start lg:w-auto">
              <Link href={`/buses/${b.registration}`} className="group flex h-full flex-col overflow-hidden rounded-xl border-[3px] border-ink bg-ink text-white shadow-[4px_4px_0_#141414] transition-transform hover:-translate-y-1">
                <div className="flex items-center justify-between bg-signal px-2 py-1 text-ink">
                  <span className="font-display text-sm font-bold">{t.home.platform} {i + 1}</span>
                  {b.is_demo && <DemoTag label={t.common.demo} />}
                </div>
                <div className="led mx-2 mt-2 whitespace-nowrap rounded bg-black px-1 py-1 text-center font-mono text-sm font-semibold tracking-[0.14em] lg:text-[11px] lg:tracking-normal">
                  {formatRegistration(b.registration)}
                </div>
                <div className="relative mx-2 mt-2 rounded-lg bg-gradient-to-b from-[#7C2D12] to-[#EA580C] p-2">
                  <BusVisual bus={b} className="mx-auto h-28 w-auto lg:h-24" />
                  {!b.photoId && <span className="sr-only">{t.home.noPhoto}</span>}
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                  {b.topViolation && <p className="font-display text-base font-bold leading-tight text-signal">{NICKNAMES[b.topViolation]}</p>}
                  <p className="text-xs text-neutral-300">
                    <span className="font-bold text-white">{b.reviewed}</span> {b.reviewed === 1 ? t.home.reviewedReport : t.home.reviewedReports}
                  </p>
                  <p className="flex items-start gap-1 text-xs text-neutral-300">
                    <MapPin className="mt-0.5 size-3 shrink-0" aria-hidden />
                    <span>{b.districts.map((d) => districtName(d, locale)).join(" → ")}</span>
                  </p>
                  <div className="mt-auto pt-1">
                    <EscalationTag e={b.escalation} t={t} />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-center text-xs font-semibold text-ink/80">{t.common.allegation}</p>
      </div>
    </section>
  );
}

/* ---------------- Road report card ---------------- */
export function ReportCard({ data, t, locale }: P & { data: HomeData }) {
  const c = data.card;
  const tiles: { label: string; value: React.ReactNode; sub?: string; big?: boolean; href?: string }[] = [
    { label: t.home.cardTotal, value: num(c.totalReports, locale), sub: fill(t.home.cardTotalSub, { b: num(c.buses, locale), p: num(c.people, locale) }), big: true },
    { label: t.home.card24, value: num(c.last24h, locale) },
    { label: t.home.cardDistrict, value: c.topDistrict ? districtName(c.topDistrict.key, locale) : t.home.cardNone },
    { label: t.home.cardReason, value: c.topReason ? violationName(c.topReason.key, locale) : t.home.cardNone },
    {
      label: t.home.cardMost,
      value: c.mostReported ? <span className="font-mono tracking-wider">{formatRegistration(c.mostReported.key)}</span> : t.home.cardNone,
      href: c.mostReported ? `/buses/${c.mostReported.key}` : undefined,
    },
    { label: t.home.cardSent, value: num(c.complaintsSent, locale) },
    { label: t.home.cardAck, value: num(c.acknowledged, locale) },
  ];
  return (
    <section aria-labelledby="card-h" className="bg-ink py-14 text-white">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHead
          id="card-h"
          dark
          kicker="Report card · रिपोर्ट कार्ड"
          title={t.home.cardTitle}
          action={data.hasDemoData ? <span className="rounded-md border-2 border-signal px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-signal">{t.common.demo}</span> : undefined}
        />
        <dl className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {tiles.map((tile) => {
            const inner = (
              <>
                <dt className={cn("text-xs font-semibold uppercase tracking-wider", tile.big ? "text-ink/70" : "text-neutral-400")}>{tile.label}</dt>
                <dd className={cn("mt-2 font-display font-bold leading-tight", tile.big ? "text-5xl sm:text-6xl" : "text-2xl sm:text-3xl")}>{tile.value}</dd>
                {tile.sub && <dd className="mt-1 text-sm font-semibold">{tile.sub}</dd>}
              </>
            );
            const cls = cn(
              "rounded-xl border-2 p-4",
              tile.big ? "col-span-2 border-signal bg-signal text-ink md:col-span-2" : "border-neutral-700 bg-neutral-900",
            );
            return tile.href ? (
              <Link key={tile.label} href={tile.href} className={cn(cls, "hover:border-signal")}>
                <div>{inner}</div>
              </Link>
            ) : (
              <div key={tile.label} className={cls}>{inner}</div>
            );
          })}
          <Link href="/statistics" className="flex items-center justify-between gap-2 rounded-xl border-2 border-dashed border-signal p-4 font-bold text-signal hover:bg-neutral-900">
            <span>{t.home.cardMap}</span>
            <ArrowRight className="size-5 shrink-0" aria-hidden />
          </Link>
        </dl>
      </div>
    </section>
  );
}

/* ---------------- Game banner ---------------- */
export function GameBanner({ t }: P) {
  return (
    <section aria-labelledby="game-h" className="mx-auto max-w-6xl px-4 py-12">
      <div className="relative overflow-hidden rounded-2xl border-[3px] border-ink bg-[#16A34A] p-6 text-white shadow-[6px_6px_0_#141414] sm:p-8">
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-10 bg-ink">
          <div className="mx-auto mt-4 h-2 w-full bg-[repeating-linear-gradient(90deg,#FACC15_0_40px,transparent_40px_80px)]" />
        </div>
        <div className="relative grid items-center gap-6 pb-8 md:grid-cols-[1fr_auto]">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-signal">{t.home.gameKicker}</p>
            <h2 id="game-h" className="mt-1 text-4xl font-bold sm:text-5xl">{t.home.gameTitle}</h2>
            <p className="mt-2 max-w-xl text-base text-green-50">{t.home.gameSub}</p>
            <ChunkyLink href="/game" tone="yellow" className="mt-5">{t.home.gamePlay}</ChunkyLink>
          </div>
          <div className="flex items-end gap-2" aria-hidden>
            <ScooterArt className="h-24 w-auto sm:h-32" />
            <BusArt registration="RJ00GAME01" busType="private" led="BACHKE!" slogan={false} className="h-32 w-auto opacity-90 sm:h-40" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Offences grid ---------------- */
export function Offences({ data, t, locale }: P & { data: HomeData }) {
  if (!data.offences.length) return null;
  return (
    <section aria-labelledby="off-h" className="mx-auto max-w-6xl px-4 py-12">
      <SectionHead id="off-h" kicker="Gunaah ki list" title={t.home.offencesTitle} sub={t.home.offencesSub} />
      {data.award && (
        <Link
          href={`/buses/${data.award.bus.registration}`}
          className="mt-6 flex flex-col items-center gap-4 rounded-2xl border-[3px] border-ink bg-signal p-5 shadow-[6px_6px_0_#141414] sm:flex-row"
        >
          <AwardArt className="h-24 w-auto shrink-0" />
          <div className="flex-1 text-center sm:text-left">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-danger">{t.home.awardKicker}</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider">{formatRegistration(data.award.bus.registration)}</p>
            <p className="text-sm font-semibold">{t.home.awardText}: {data.award.count}</p>
          </div>
          <BusArt registration={data.award.bus.registration} busType={data.award.bus.bus_type} className="h-24 w-auto shrink-0" />
        </Link>
      )}
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.offences.map((b) => (
          <li key={b.id}>
            <Link href={`/buses/${b.registration}`} className="flex h-full flex-col rounded-2xl border-[3px] border-ink bg-card p-4 shadow-[4px_4px_0_#141414] transition-transform hover:-translate-y-1">
              <div className="flex items-start gap-3">
                <div className="w-20 shrink-0 rounded-lg bg-gradient-to-b from-amber-100 to-amber-300 p-1">
                  <BusVisual bus={b} className="h-20 w-auto" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-lg font-semibold tracking-wider">{formatRegistration(b.registration)}</p>
                  <p className="truncate text-xs text-muted">{[b.operator, busTypeName(b.bus_type, locale)].filter(Boolean).join(" · ")}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {b.is_demo && <DemoTag label={t.common.demo} />}
                    <EscalationTag e={b.escalation} t={t} />
                  </div>
                </div>
              </div>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t.home.offencesTitle}>
                {b.counts.map((c) => (
                  <li
                    key={c.code}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border-2 px-2 py-0.5 text-xs font-bold",
                      isSerious(c.code) ? "border-ink bg-ink text-white" : "border-ink/20 bg-paper text-ink",
                    )}
                  >
                    {violationName(c.code, locale)}
                    <span className={cn("rounded px-1 font-mono", isSerious(c.code) ? "bg-danger text-white" : "bg-signal text-ink")}>×{c.count}</span>
                  </li>
                ))}
              </ul>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold text-muted">{t.common.allegation}</p>
        {data.offencesMore > 0 && (
          <ChunkyLink href="/buses?sort=reviewed" tone="white" className="min-h-12 text-base">
            {fill(t.home.showMore, { n: data.offencesMore })}
          </ChunkyLink>
        )}
      </div>
    </section>
  );
}

/* ---------------- Report CTA ---------------- */
export function ReportCta({ t }: P) {
  return (
    <section aria-labelledby="cta-h" className="relative overflow-hidden border-y-[3px] border-ink bg-signal py-14">
      <div aria-hidden className="hazard absolute inset-x-0 top-0 h-3" />
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-[auto_1fr]">
        <HornArt className="mx-auto h-36 w-auto md:h-44" />
        <div>
          <h2 id="cta-h" className="text-4xl font-bold sm:text-5xl">{t.home.reportTitle}</h2>
          <p className="mt-3 max-w-xl text-base sm:text-lg">{t.home.reportSub}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <ChunkyLink href="/report" tone="red" className="min-h-16 px-8 text-xl">
              <FileWarning className="size-6" aria-hidden /> {t.home.reportBtn}
            </ChunkyLink>
            <MoreLink href="/report/status">{t.home.trackLink}</MoreLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Ticket cards ---------------- */
function Ticket({ r, t, locale }: P & { r: HomeTicket }) {
  return (
    <article className="ticket relative flex h-full flex-col overflow-hidden rounded-xl border-[3px] border-ink bg-[#FFFBEB] shadow-[4px_4px_0_#141414]">
      <header className="flex items-center justify-between gap-2 border-b-2 border-dashed border-ink/40 bg-[#FDE68A] px-4 py-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-widest">{t.home.ticket}</span>
        <span className="font-mono text-[11px] font-semibold">{r.tracking_id}</span>
      </header>
      {r.photoId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={withBase(`/api/evidence/${r.photoId}`)} alt={`Moderated evidence for report ${r.tracking_id}`} className="aspect-video w-full object-cover" loading="lazy" />
      ) : (
        <div className="ticket-dots flex h-44 items-center justify-center border-b-2 border-dashed border-ink/30">
          <BusArt registration={r.registration} busType={r.bus_type} slogan={false} className="h-36 w-auto" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-1.5">
          {r.is_demo && <DemoTag label={t.common.demo} />}
          <span className={cn("rounded-full border-2 px-2 py-0.5 text-[11px] font-bold", r.involvement === "affected" ? "border-danger bg-red-50 text-danger" : "border-ink/30 bg-white")}>
            {label(INVOLVEMENT, r.involvement, locale)}
          </span>
          {r.complaint_filed !== "unknown" && r.complaint_filed !== "none" && (
            <span className="rounded-full border-2 border-go bg-green-50 px-2 py-0.5 text-[11px] font-bold text-go">{label(COMPLAINT_FILED, r.complaint_filed, locale)}</span>
          )}
        </div>
        <p className="text-sm font-semibold">
          {r.reporter_label || t.home.anonymous} · {districtName(r.district, locale)}
        </p>
        <Link href={`/buses/${r.registration}`} className="w-fit rounded border-2 border-ink bg-white px-2 py-0.5 font-mono text-lg font-semibold tracking-wider hover:bg-signal">
          {formatRegistration(r.registration)}
        </Link>
        <p className="flex items-start gap-1 text-xs text-muted">
          <MapPin className="mt-0.5 size-3 shrink-0" aria-hidden />
          {r.location}
        </p>
        <ul className="flex flex-wrap gap-1">
          {r.violations.map((v) => (
            <li key={v} className={cn("rounded px-1.5 py-0.5 text-[11px] font-bold", isSerious(v) ? "bg-ink text-white" : "bg-signal text-ink")}>{violationName(v, locale)}</li>
          ))}
        </ul>
        {r.summary && <blockquote className="border-l-4 border-signal pl-3 text-sm italic text-neutral-700">“{r.summary}”</blockquote>}
        <p className="mt-auto pt-2 font-mono text-xs text-muted">{formatDate(r.incident_at, locale)}</p>
      </div>
    </article>
  );
}

export function LatestTickets({ data, t, locale }: P & { data: HomeData }) {
  if (!data.latest.length) return null;
  return (
    <section aria-labelledby="latest-h" className="mx-auto max-w-6xl px-4 py-12">
      <SectionHead id="latest-h" kicker="Taaza khabar" title={t.home.latestTitle} sub={t.home.latestSub} action={<MoreLink href="/buses">{t.home.viewRegistry}</MoreLink>} />
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.latest.map((r) => (
          <li key={r.tracking_id}>
            <Ticket r={r} t={t} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- News ---------------- */
export function News({ data, t, locale }: P & { data: HomeData }) {
  if (!data.news.length) return null;
  return (
    <section aria-labelledby="news-h" className="mx-auto max-w-6xl px-4 py-12">
      <SectionHead id="news-h" kicker="Akhbaar" title={t.home.newsTitle} sub={t.home.newsSub} action={<MoreLink href="/incidents">{t.home.viewIncidents}</MoreLink>} />
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {data.news.map((n) => (
          <li key={n.id}>
            <a href={n.url} target="_blank" rel="noopener noreferrer nofollow" className="flex h-full flex-col rounded-xl border-2 border-ink bg-card p-4 hover:bg-paper">
              <div className="flex items-center justify-between gap-2">
                <Newspaper className="size-5" aria-hidden />
                <div className="flex gap-1">
                  {n.is_demo && <DemoTag label={t.common.demo} />}
                  {n.is_official && <span className="rounded bg-go px-1.5 py-0.5 text-[10px] font-bold text-white">{t.home.official}</span>}
                </div>
              </div>
              <h3 className="mt-3 font-display text-base font-bold leading-snug">{n.title}</h3>
              <p className="mt-auto flex items-center gap-1 pt-3 text-xs text-muted">
                {n.publisher} · {districtName(n.district, locale)}
                {n.published_at && <> · {formatDate(n.published_at, locale)}</>}
                <ExternalLink className="ml-auto size-3.5 shrink-0" aria-hidden />
              </p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- Points ---------------- */
export function Points({ t, locale }: P) {
  const rows = [...VIOLATIONS].sort((a, b) => b.weight - a.weight);
  return (
    <section aria-labelledby="pts-h" className="mx-auto max-w-6xl px-4 py-12">
      <SectionHead id="pts-h" kicker="Hisaab kitaab" title={t.home.pointsTitle} sub={t.home.pointsSub} />
      <ol className="mt-6 grid gap-2 md:grid-cols-2">
        {rows.map((v) => (
          <li key={v.code} className="flex items-center gap-3 rounded-xl border-2 border-ink bg-card p-3">
            <span className={cn("flex size-12 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-ink font-display leading-none", isSerious(v.code) ? "bg-ink text-signal" : "bg-signal text-ink")}>
              <span className="text-xl font-bold">{v.weight}</span>
              <span className="text-[9px] font-bold uppercase">{t.home.points}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{violationName(v.code, locale)}</span>
              <span className="block text-xs text-muted">{locale === "hi" ? v.en : v.hi}</span>
            </span>
            <span className="shrink-0 rounded-full border-2 border-ink bg-paper px-3 py-1 font-display text-sm font-bold">{NICKNAMES[v.code]}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------------- Good deeds ---------------- */
export function GoodWall({ data, t, locale }: P & { data: HomeData }) {
  return (
    <section aria-labelledby="good-h" className="relative overflow-hidden bg-[#DCFCE7] py-14">
      <BandhaniBorder className="absolute inset-x-0 top-0 h-3 w-full" color="#16A34A" />
      <div className="relative mx-auto max-w-6xl px-4">
        <SectionHead
          id="good-h"
          kicker="Shabaash · शाबाश"
          title={t.home.goodTitle}
          sub={t.home.goodSub}
          action={
            <ChunkyLink href="/good-deed" tone="green">
              <Heart className="size-5" aria-hidden /> {t.home.goodCta}
            </ChunkyLink>
          }
        />
        {data.good.top && (
          <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border-[3px] border-ink bg-go p-5 text-white shadow-[6px_6px_0_#141414] sm:flex-row">
            <Trophy className="size-14 shrink-0 text-signal" aria-hidden />
            <div className="flex-1 text-center sm:text-left">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-signal">{t.home.goodTop}</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-wider">{formatRegistration(data.good.top.registration)}</p>
              <p className="text-sm font-semibold">
                {[data.good.top.operator, `${data.good.top.count} ${t.home.goodDeeds}`].filter(Boolean).join(" · ")}
              </p>
            </div>
            <BusArt registration={data.good.top.registration} busType={data.good.top.bus_type} led="SHABAASH!" className="h-24 w-auto shrink-0" />
          </div>
        )}
        {data.good.items.length ? (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.good.items.map((g) => (
              <li key={g.id} className="flex h-full flex-col rounded-xl border-2 border-ink bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded border-2 border-ink px-2 py-0.5 font-mono text-sm font-semibold tracking-wider">{formatRegistration(g.registration)}</span>
                  {g.is_demo && <DemoTag label={t.common.demo} />}
                </div>
                <ul className="mt-3 flex flex-wrap gap-1">
                  {g.deeds.map((d) => (
                    <li key={d} className="rounded-full bg-go/10 px-2 py-0.5 text-[11px] font-bold text-go">{label(GOOD_DEED_LABELS, d, locale)}</li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-neutral-700">“{g.note}”</p>
                <p className="mt-auto pt-3 text-xs text-muted">
                  {g.reporter_label} · {districtName(g.district, locale)} · {formatDate(g.created_at, locale)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-xl border-2 border-dashed border-go p-8 text-center font-semibold text-go">{t.home.goodEmpty}</p>
        )}
      </div>
    </section>
  );
}
