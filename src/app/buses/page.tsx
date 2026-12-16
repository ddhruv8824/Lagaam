import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";
import { getBackend } from "@/lib/data";
import { listBusSummaries } from "@/lib/services/public";
import { BusCard } from "@/components/buses/bus-card";
import { RegistryFilters, type RegistryParams } from "@/components/buses/registry-filters";
import { Button } from "@/components/ui/button";
import { Card, Notice } from "@/components/ui/card";

export const metadata: Metadata = { title: "Bus registry" };

const str = (v: string | string[] | undefined) => (typeof v === "string" && v ? v.slice(0, 40) : undefined);

export default async function BusesPage({ searchParams }: PageProps<"/buses">) {
  const { t, locale } = await getDictionary();
  const sp = await searchParams;
  const p: RegistryParams = {
    q: str(sp.q), district: str(sp.district), violation: str(sp.violation), type: str(sp.type),
    from: str(sp.from), to: str(sp.to), sort: str(sp.sort),
  };
  const page = Math.max(1, Number(str(sp.page) ?? 1) || 1);
  const { db } = await getBackend();
  const data = await listBusSummaries(db, { ...p, sort: p.sort === "reviewed" ? "reviewed" : "latest", page });

  const pageHref = (n: number) => {
    const qs = new URLSearchParams(Object.entries({ ...p, page: String(n) }).filter(([, v]) => v) as [string, string][]);
    return `/buses?${qs.toString()}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-bold sm:text-5xl">{t.buses.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t.buses.sub}</p>
      <Notice className="mt-4">{t.common.allegation}</Notice>
      <div className="mt-6"><RegistryFilters t={t} locale={locale} p={p} /></div>
      <p className="mt-6 text-sm font-semibold" aria-live="polite">{data.total} {t.buses.results}</p>
      {data.items.length ? (
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((b) => <BusCard key={b.id} bus={b} t={t} locale={locale} />)}
        </div>
      ) : (
        <Card className="mt-3 p-10 text-center">
          <p className="text-xl font-bold">{t.buses.empty}</p>
          <p className="mt-2 text-muted">{t.buses.emptyHint}</p>
          <div className="mt-5 flex justify-center gap-3">
            <Button asChild variant="outline"><Link href="/buses">{t.common.reset}</Link></Button>
            <Button asChild><Link href={p.q ? `/report?registration=${encodeURIComponent(p.q)}` : "/report"}>{t.nav.report}</Link></Button>
          </div>
        </Card>
      )}
      {data.pages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-between gap-3">
          {data.page > 1 ? <Button asChild variant="outline"><Link href={pageHref(data.page - 1)}>{t.common.previous}</Link></Button> : <span />}
          <span className="text-sm font-semibold">{t.common.page} {data.page} {t.common.of} {data.pages}</span>
          {data.page < data.pages ? <Button asChild variant="outline"><Link href={pageHref(data.page + 1)}>{t.common.next}</Link></Button> : <span />}
        </nav>
      )}
    </div>
  );
}
