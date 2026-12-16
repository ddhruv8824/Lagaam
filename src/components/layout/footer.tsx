import Link from "next/link";
import { Logo } from "./logo";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { SITE } from "@/lib/config/site";

export function Footer({ t, locale }: { t: Dictionary; locale: "en" | "hi" }) {
  return (
    <footer className="mt-20 border-t-2 border-ink bg-ink text-white">
      <div className="hazard h-2" aria-hidden />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Logo className="[&_span.font-display]:text-white" />
          <p className="mt-3 font-display text-lg font-semibold text-signal">{locale === "hi" ? SITE.taglineHi : SITE.taglineEn}</p>
          <p className="mt-3 max-w-md text-sm text-neutral-300">{t.footer.line}</p>
        </div>
        <ul className="space-y-2 text-sm">
          <li><Link className="hover:text-signal" href="/report">{t.nav.report}</Link></li>
          <li><Link className="hover:text-signal" href="/report/status">{t.nav.track}</Link></li>
          <li><Link className="hover:text-signal" href="/buses">{t.nav.registry}</Link></li>
          <li><Link className="hover:text-signal" href="/incidents">{t.nav.accidents}</Link></li>
          <li><Link className="hover:text-signal" href="/statistics">{t.nav.statistics}</Link></li>
          <li><Link className="hover:text-signal" href="/good-deed">{t.nav.good}</Link></li>
          <li><Link className="hover:text-signal" href="/game">{t.nav.game}</Link></li>
        </ul>
        <ul className="space-y-2 text-sm">
          <li><Link className="hover:text-signal" href="/about">{t.nav.about}</Link></li>
          <li><Link className="hover:text-signal" href="/privacy">{t.nav.privacy}</Link></li>
          <li><Link className="hover:text-signal" href="/privacy#corrections">{t.footer.correction}</Link></li>
          <li><Link className="hover:text-signal" href="/admin">{t.footer.admin}</Link></li>
        </ul>
      </div>
      <p className="border-t border-neutral-800 px-4 py-4 text-center text-xs text-neutral-400">{t.common.allegation} · {t.home.emergency}</p>
    </footer>
  );
}
