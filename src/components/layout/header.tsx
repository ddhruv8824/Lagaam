"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { setLocaleAction } from "@/app/actions";
import { cn } from "@/lib/utils";

export function Header() {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/buses", label: t.nav.registry },
    { href: "/incidents", label: t.nav.accidents },
    { href: "/statistics", label: t.nav.statistics },
  ];

  const switchLocale = () =>
    start(async () => {
      await setLocaleAction(locale === "en" ? "hi" : "en");
      router.refresh();
    });

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-signal focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" aria-label="LAGAAM home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={cn("rounded-md px-3 py-2 text-sm font-semibold hover:bg-neutral-200/60", isActive(l.href) && "underline decoration-signal decoration-4 underline-offset-8")}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={switchLocale}
            disabled={pending}
            className="h-11 rounded-lg border-2 border-ink bg-card px-3 text-sm font-bold hover:bg-neutral-100"
            aria-label={locale === "en" ? "हिंदी में देखें" : "View in English"}
          >
            {locale === "en" ? "हिं" : "EN"}
          </button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/report">{t.nav.report}</Link>
          </Button>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-ink md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t-2 border-ink bg-paper px-4 pb-4 md:hidden">
          <ul className="flex flex-col py-2">
            {[...links, { href: "/good-deed", label: t.nav.good }, { href: "/game", label: t.nav.game }, { href: "/report/status", label: t.nav.track }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="flex h-12 items-center border-b border-line text-base font-semibold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="w-full">
            <Link href="/report" onClick={() => setOpen(false)}>{t.nav.report}</Link>
          </Button>
        </nav>
      )}
    </header>
  );
}
