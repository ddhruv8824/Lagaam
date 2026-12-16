import { existsSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { ArrowRight, Camera, Eye, Lightbulb, ShieldAlert, Smartphone } from "lucide-react";
import { getBackend } from "@/lib/data";
import { getDictionary } from "@/lib/i18n/server";
import { getHomeData } from "@/lib/services/home";
import { HeroBus } from "@/components/home/hero-bus";
import { FolkMusicButton } from "@/components/home/folk-music";
import { DesertDusk } from "@/components/art/scenes";
import { PlateSearch } from "@/components/home/plate-search";
import { ChunkyLink } from "@/components/home/chunky";
import { HornButton, InstallButton } from "@/components/home/hero-widgets";
import { Leaderboard } from "@/components/home/leaderboard";
import { BusAdda, GameBanner, GoodWall, LatestTickets, News, Offences, Points, ReportCard, ReportCta } from "@/components/home/sections";

export default async function HomePage() {
  const { t, locale } = await getDictionary();
  const { db } = await getBackend();
  const data = await getHomeData(db);
  // Optional licensed recording dropped into public/audio (see public/audio/README.md).
  const hasSong = existsSync(path.join(process.cwd(), "public", "audio", "rail-gadi-chale.mp3"));

  const steps = [
    { icon: Eye, title: t.home.step1, body: t.home.step1d },
    { icon: Camera, title: t.home.step2, body: t.home.step2d },
    { icon: ShieldAlert, title: t.home.step3, body: t.home.step3d },
  ];

  return (
    <>
      {/* Hero — original desert-dusk illustration */}
      <section className="relative isolate overflow-hidden border-b-[3px] border-ink bg-[#1E1B4B] text-white">
        <DesertDusk className="absolute inset-0 -z-10 h-full w-full" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1E1B4B]/90 via-[#1E1B4B]/55 to-transparent" />
        <div className="mx-auto grid max-w-6xl items-end gap-6 px-4 pb-12 pt-10 sm:pt-14 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-signal">{t.home.kicker}</p>
            <p className="mt-3 inline-flex rounded-md border-2 border-ink bg-signal px-3 py-1 font-display text-sm font-bold text-ink shadow-[3px_3px_0_#141414]">
              {locale === "hi" ? "बेलगाम ड्राइविंग पर लगाम।" : "Belagaam driving par lagaam."}
            </p>
            <h1 className="mt-5 text-[2.5rem] font-bold leading-[1.02] [text-shadow:0_3px_0_#141414] sm:text-6xl lg:text-[4.2rem]">{t.home.heroTitle}</h1>
            <p className="mt-4 max-w-xl text-lg text-amber-50 sm:text-xl">{t.home.heroSub}</p>
            <div className="mt-7 grid gap-3 sm:flex sm:flex-wrap">
              <ChunkyLink href="/report" tone="red">{t.home.ctaComplain} <ArrowRight className="size-5" aria-hidden /></ChunkyLink>
              <ChunkyLink href="/buses?sort=reviewed" tone="yellow">{t.home.ctaTop}</ChunkyLink>
              <ChunkyLink href="/good-deed" tone="green">{t.home.ctaGood}</ChunkyLink>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <InstallButton />
              <FolkMusicButton hasSong={hasSong} />
              <HornButton />
            </div>
          </div>
          <HeroBus />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pb-10">
          <PlateSearch dark />
        </div>
        <div className="hazard h-3" aria-hidden />
      </section>

      <BusAdda data={data} t={t} locale={locale} />
      <ReportCard data={data} t={t} locale={locale} />
      <GameBanner t={t} locale={locale} />
      <Offences data={data} t={t} locale={locale} />

      <section aria-labelledby="lb-h" className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-danger">Top 10</p>
            <h2 id="lb-h" className="mt-1 text-3xl font-bold sm:text-4xl">{t.home.leaderTitle}</h2>
            <p className="mt-2 text-sm text-neutral-600 sm:text-base">{t.home.leaderSub}</p>
          </div>
        </div>
        <div className="mt-6">
          <Leaderboard rows={data.leaderboard} />
        </div>
      </section>

      <ReportCta t={t} locale={locale} />
      <LatestTickets data={data} t={t} locale={locale} />
      <News data={data} t={t} locale={locale} />
      <Points t={t} locale={locale} />
      <GoodWall data={data} t={t} locale={locale} />

      {/* How it works + safety */}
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
          <div className="mt-8 flex flex-col gap-4 rounded-[var(--radius-card)] border-2 border-dashed border-neutral-600 p-5 sm:flex-row sm:items-center">
            <Lightbulb className="size-8 shrink-0 text-signal" aria-hidden />
            <div className="flex-1">
              <h3 className="text-lg font-bold">{t.home.ideasTitle}</h3>
              <p className="text-sm text-neutral-300">{t.home.ideasSub}</p>
            </div>
            <Link href="/privacy#corrections" className="font-bold text-signal underline underline-offset-4">{t.home.ideasCta}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
