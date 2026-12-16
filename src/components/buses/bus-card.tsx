import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { BusSummary } from "@/lib/types";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { NumberPlate } from "@/components/ui/number-plate";
import { Card, DemoTag, Tag } from "@/components/ui/card";
import { busTypeName } from "@/lib/config/bus-types";
import { districtName } from "@/lib/config/districts";
import { formatDate } from "@/lib/time";

export function BusCard({ bus, t, locale }: { bus: BusSummary; t: Dictionary; locale: Locale }) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <NumberPlate registration={bus.registration} />
        {bus.is_demo && <DemoTag label={t.common.demo} />}
      </div>
      <p className="mt-3 font-semibold">{bus.operator ?? <span className="text-muted">{t.common.operatorUnknown}</span>}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Tag>{busTypeName(bus.bus_type, locale)}</Tag>
        {bus.districts.slice(0, 3).map((d) => (
          <Tag key={d}>{districtName(d, locale)}</Tag>
        ))}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
        <div>
          <dt className="text-xs text-muted">{t.common.reviewedReports}</dt>
          <dd className="font-display text-3xl font-bold">{bus.reviewed_reports}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">{t.common.lastReport}</dt>
          <dd className="mt-2 text-sm font-semibold">{formatDate(bus.last_report_at, locale)}</dd>
        </div>
      </dl>
      <Link
        href={`/buses/${bus.registration}`}
        className="mt-4 inline-flex h-11 items-center justify-between rounded-lg border-2 border-ink px-4 text-sm font-semibold hover:bg-signal"
      >
        {t.common.details}
        <ArrowRight className="size-4" />
      </Link>
    </Card>
  );
}
