import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { DISTRICTS } from "@/lib/config/districts";
import { VIOLATIONS } from "@/lib/config/violations";
import { BUS_TYPES, busTypeName } from "@/lib/config/bus-types";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-controls";

export interface RegistryParams {
  q?: string; district?: string; violation?: string; type?: string; from?: string; to?: string; sort?: string;
}

/** Plain GET form — works without JavaScript and keeps filters shareable in the URL. */
export function RegistryFilters({ t, locale, p }: { t: Dictionary; locale: Locale; p: RegistryParams }) {
  return (
    <form method="get" className="grid gap-3 rounded-[var(--radius-card)] border-2 border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2">
        <Label htmlFor="q">{t.home.plateLabel}</Label>
        <Input id="q" name="q" defaultValue={p.q} placeholder={t.buses.searchPlaceholder} className="font-mono uppercase tracking-wider" autoCapitalize="characters" />
      </div>
      <div>
        <Label htmlFor="district">{t.common.district}</Label>
        <Select id="district" name="district" defaultValue={p.district ?? ""}>
          <option value="">{t.common.allDistricts}</option>
          {DISTRICTS.map((d) => <option key={d.code} value={d.code}>{d[locale]}</option>)}
        </Select>
      </div>
      <div>
        <Label htmlFor="type">{t.common.busType}</Label>
        <Select id="type" name="type" defaultValue={p.type ?? ""}>
          <option value="">{t.common.allTypes}</option>
          {BUS_TYPES.map((b) => <option key={b} value={b}>{busTypeName(b, locale)}</option>)}
        </Select>
      </div>
      <div>
        <Label htmlFor="violation">{t.common.violation}</Label>
        <Select id="violation" name="violation" defaultValue={p.violation ?? ""}>
          <option value="">{t.common.allViolations}</option>
          {VIOLATIONS.map((v) => <option key={v.code} value={v.code}>{v[locale]}</option>)}
        </Select>
      </div>
      <div>
        <Label htmlFor="from">{t.common.from}</Label>
        <Input id="from" name="from" type="date" defaultValue={p.from} />
      </div>
      <div>
        <Label htmlFor="to">{t.common.to}</Label>
        <Input id="to" name="to" type="date" defaultValue={p.to} />
      </div>
      <div>
        <Label htmlFor="sort">{t.buses.sort}</Label>
        <Select id="sort" name="sort" defaultValue={p.sort ?? "latest"}>
          <option value="latest">{t.buses.sortLatest}</option>
          <option value="reviewed">{t.buses.sortReviewed}</option>
        </Select>
      </div>
      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
        <Button type="submit" variant="dark" className="flex-1 sm:flex-none">{t.common.apply}</Button>
        <Button asChild variant="ghost"><Link href="/buses">{t.common.reset}</Link></Button>
      </div>
    </form>
  );
}
