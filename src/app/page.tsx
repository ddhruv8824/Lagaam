import Link from "next/link";
import { ArrowRight, Camera, Eye, ShieldAlert, Smartphone } from "lucide-react";
import { getBackend } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { getPublicStats, listAccidents, listBusSummaries } from "@/lib/services/public";
import { Button } from "@/components/ui/button";
import { Card, Notice } from "@/components/ui/card";
import { BusCard } from "@/components/buses/bus-card";
import { IncidentCard } from "@/components/incidents/incident-card";
import { PlateSearch } from "@/components/home/plate-search";

export default async function HomePage() {
  const { t, locale } = await getDictionary();
  const { db } = await getBackend();
  const [stats, frequent, incidents] = await Promise.all([
    getPublicStats(db),
    listBusSummaries(db, { sort: "reviewed", pageSize: 6 }),
    listAccidents(db, { limit: 3 }),
  ]);

  const statCards = [
    { label: t.home.statTotal, value: stats.totalReports },
    { label: t.home.statReviewed, value: stats.reviewedReports },
    { label: t.home.statBuses, value: stats.uniqueBuses },
    { label: t.home.statAccidents, value: stats.accidents24h },
  ];

  const steps = [
    { icon: Eye, title: t.home.step1, body: t.home.step1d },
    { icon: Camera, title: t.home.step2, body: t.home.step2d },
    { icon: ShieldAlert, title: t.home.step3, body: t.home.step3d },
  ];

  return (
    <>
      {/* Hero */}
      <section className="border-b-2 border-ink">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:pt-16">
          <p className="inline-flex items-center gap-2 rounded-md bg-ink px-3 py-1 font-display text-sm font-bold text-signal">
            {locale === "hi" ? "बेलगाम ड्राइविंग पर लगाम।" : "Belagaam driving par lagaam."}
          </p>
          <h1 className="mt-5 max-w-4xl text-[2.6rem] font-bold leading-[1.02] sm:text-6xl lg:text-7xl">
            {t.home.heroTitle}
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-neutral-700 sm:text-xl">{t.home.heroSub}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/report">{t.home.ctaReport}<ArrowRight /></Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/buses">{t.home.ctaSearch}</Link>
            </Button>
          </div>
          <div className="mt-10">
            <PlateSearch />
          </div>
        </div>
        <div className="hazard h-3" aria-hidden />
      </section>

      {/* Stats */}
      <section aria-labelledby="stats-h" className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="stats-h" className="text-2xl font-bold sm:text-3xl">{t.home.statsTitle}</h2>
          {stats.hasDemoData && <p className="text-sm font-medium text-muted">{t.common.demoBanner}</p>}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statCards.map((s, i) => (
            <Card key={s.label} className={i === 0 ? "border-ink bg-signal p-5" : "p-5"}>
              <p className="font-display text-4xl font-bold sm:text-5xl">{s.value.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN")}</p>
              <p className="mt-2 text-sm font-medium leading-snug">{s.label}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Frequently reported */}
      <section aria-labelledby="freq-h" className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="freq-h" className="text-2xl font-bold sm:text-3xl">{t.home.frequentTitle}</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">{t.home.frequentSub}</p>
          </div>
          <Link href="/buses?sort=reviewed" className="inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">
            {t.home.viewRegistry} <ArrowRight className="size-4" />
          </Link>
        </div>
        <Notice className="mt-4">{t.common.allegation}</Notice>
        {frequent.items.length ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {frequent.items.map((b) => <BusCard key={b.id} bus={b} t={t} locale={locale} />)}
          </div>
        ) : (
          <Card className="mt-5 p-8 text-center text-muted">{t.buses.empty}</Card>
        )}
      </section>

      {/* Incidents */}
      <section aria-labelledby="inc-h" className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="inc-h" className="text-2xl font-bold sm:text-3xl">{t.home.incidentsTitle}</h2>
          <Link href="/incidents" className="inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">
            {t.home.viewIncidents} <ArrowRight className="size-4" />
          </Link>
        </div>
        {incidents.length ? (
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {incidents.map((a) => <IncidentCard key={a.id} a={a} t={t} locale={locale} />)}
          </div>
        ) : (
          <Card className="mt-5 p-8 text-center text-muted">{t.incidents.empty}</Card>
        )}
      </section>

      {/* How it works */}
      <section aria-labelledby="how-h" className="bg-ink py-14 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h2 id="how-h" className="text-3xl font-bold sm:text-4xl">{t.home.howTitle}</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-[var(--radius-card)] border-2 border-neutral-700 p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-signal font-display text-lg font-bold text-ink">{i + 1}</span>
                  <s.icon className="size-6 text-signal" aria-hidden />
                </div>
                <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm text-neutral-300">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex items-start gap-4 rounded-[var(--radius-card)] border-2 border-signal bg-signal p-5 text-ink">
            <Smartphone className="mt-0.5 size-7 shrink-0" aria-hidden />
            <p className="text-base font-semibold sm:text-lg">{t.home.safety} <span className="font-bold">{t.home.emergency}</span></p>
          </div>
        </div>
      </section>
    </>
  );
}
