import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";
import { getBackend } from "@/lib/data";
import { getStatsData } from "@/lib/services/public";
import { DISTRICTS } from "@/lib/config/districts";
import { StatsCharts } from "@/components/stats/charts";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/form-controls";

export const metadata: Metadata = { title: "Statistics" };

const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export default async function StatisticsPage({ searchParams }: PageProps<"/statistics">) {
  const { t, locale } = await getDictionary();
  const sp = await searchParams;
  const district = typeof sp.district === "string" && DISTRICTS.some((d) => d.code === sp.district) ? sp.district : undefined;
  const { db } = await getBackend();
  const data = await getStatsData(db, { from: date(sp.from), to: date(sp.to), district });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-bold sm:text-5xl">{t.stats.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t.stats.sub}</p>
      {data.hasDemoData && <Notice className="mt-4">{t.common.demoBanner}</Notice>}
      <form method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded-[var(--radius-card)] border-2 border-line bg-card p-4">
        <div><Label htmlFor="from">{t.common.from}</Label><Input id="from" name="from" type="date" defaultValue={data.range.from} /></div>
        <div><Label htmlFor="to">{t.common.to}</Label><Input id="to" name="to" type="date" defaultValue={data.range.to} /></div>
        <div>
          <Label htmlFor="district">{t.common.district}</Label>
          <Select id="district" name="district" defaultValue={district ?? ""} className="w-56">
            <option value="">{t.common.allDistricts}</option>
            {DISTRICTS.map((d) => <option key={d.code} value={d.code}>{d[locale]}</option>)}
          </Select>
        </div>
        <Button type="submit" variant="dark">{t.common.apply}</Button>
        <Button asChild variant="ghost"><Link href="/statistics">{t.common.reset}</Link></Button>
      </form>
      <p className="mt-6 text-sm font-semibold">{data.total} {t.stats.reports}</p>
      <div className="mt-3"><StatsCharts data={data} /></div>
    </div>
  );
}
