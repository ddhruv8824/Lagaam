import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";
import { getBackend } from "@/lib/data";
import { listAccidents } from "@/lib/services/public";
import { DISTRICTS } from "@/lib/config/districts";
import { IncidentCard } from "@/components/incidents/incident-card";
import { Button } from "@/components/ui/button";
import { Card, Notice } from "@/components/ui/card";
import { Label, Select } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Accident tracker" };

const RANGES = [
  { key: "1", days: 1 },
  { key: "7", days: 7 },
  { key: "30", days: 30 },
  { key: "all", days: undefined },
] as const;

export default async function IncidentsPage({ searchParams }: PageProps<"/incidents">) {
  const { t, locale } = await getDictionary();
  const sp = await searchParams;
  const range = RANGES.find((r) => r.key === sp.range) ?? RANGES[2];
  const district = typeof sp.district === "string" && DISTRICTS.some((d) => d.code === sp.district) ? sp.district : undefined;
  const { db } = await getBackend();
  const items = await listAccidents(db, { days: range.days, district });
  const labels: Record<string, string> = { "1": t.incidents.last24, "7": t.incidents.last7, "30": t.incidents.last30, all: t.incidents.all };
  const href = (r: string) => `/incidents?range=${r}${district ? `&district=${district}` : ""}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl font-bold sm:text-5xl">{t.incidents.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t.incidents.sub}</p>
      <Notice className="mt-4">{t.incidents.disclaimer}</Notice>

      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <nav aria-label="Time range" className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <Link
              key={r.key}
              href={href(r.key)}
              aria-current={r.key === range.key ? "page" : undefined}
              className={cn("inline-flex h-11 items-center rounded-lg border-2 px-4 text-sm font-semibold", r.key === range.key ? "border-ink bg-ink text-signal" : "border-line bg-card hover:border-ink")}
            >
              {labels[r.key]}
            </Link>
          ))}
        </nav>
        <form method="get" className="flex items-end gap-2">
          <input type="hidden" name="range" value={range.key} />
          <div>
            <Label htmlFor="district">{t.common.district}</Label>
            <Select id="district" name="district" defaultValue={district ?? ""} className="w-56">
              <option value="">{t.common.allDistricts}</option>
              {DISTRICTS.map((d) => <option key={d.code} value={d.code}>{d[locale]}</option>)}
            </Select>
          </div>
          <Button type="submit" variant="dark">{t.common.apply}</Button>
        </form>
      </div>

      <p className="mt-6 text-sm font-semibold" aria-live="polite">{items.length}</p>
      {items.length ? (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {items.map((a) => <IncidentCard key={a.id} a={a} t={t} locale={locale} />)}
        </div>
      ) : (
        <Card className="mt-3 p-10 text-center text-muted">{t.incidents.empty}</Card>
      )}
    </div>
  );
}
