import type { Metadata } from "next";
import { headers } from "next/headers";
import { getDictionary } from "@/lib/i18n/server";
import { getBackend } from "@/lib/data";
import { trackReport } from "@/lib/services/reports";
import { trackSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/security/request";
import { formatDateTime } from "@/lib/time";
import { Button } from "@/components/ui/button";
import { Card, Notice, Tag } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/form-controls";
import { NumberPlate } from "@/components/ui/number-plate";

export const metadata: Metadata = { title: "Track report" };

const tone = { pending: "yellow", needs_evidence: "yellow", approved: "green", rejected: "red", duplicate: "neutral" } as const;

export default async function StatusPage({ searchParams }: PageProps<"/report/status">) {
  const { t, locale } = await getDictionary();
  const sp = await searchParams;
  const raw = typeof sp.id === "string" ? sp.id : "";
  let result: Awaited<ReturnType<typeof trackReport>> | "invalid" | "limited" = null;
  if (raw) {
    const parsed = trackSchema.safeParse({ tracking_id: raw });
    if (!parsed.success) result = "invalid";
    else if (!rateLimit("track", clientIp(await headers())).ok) result = "limited";
    else result = await trackReport((await getBackend()).db, parsed.data.tracking_id);
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-4xl font-bold">{t.status.title}</h1>
      <p className="mt-2 text-muted">{t.status.sub}</p>
      <form method="get" className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="id">{t.report.trackingId}</Label>
          <Input id="id" name="id" defaultValue={raw} placeholder={t.status.placeholder} className="font-mono uppercase tracking-wider" autoCapitalize="characters" required />
        </div>
        <Button type="submit" variant="dark" size="lg">{t.status.check}</Button>
      </form>

      {raw && (result === null || result === "invalid") && <Notice tone="red" className="mt-6">{t.status.notFound}</Notice>}
      {result === "limited" && <Notice tone="red" className="mt-6">{t.errors.rate_limited}</Notice>}
      {result && typeof result === "object" && (
        <Card className="mt-6 p-6" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <code className="font-mono text-lg font-semibold">{result.tracking_id}</code>
            <Tag tone={tone[result.status]} className="text-sm">{t.status[result.status]}</Tag>
          </div>
          <div className="mt-4"><NumberPlate registration={result.registration} /></div>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-muted">{t.status.submitted}</dt><dd className="font-semibold">{formatDateTime(result.created_at, locale)}</dd></div>
            <div><dt className="text-muted">{t.status.reviewedAt}</dt><dd className="font-semibold">{formatDateTime(result.reviewed_at, locale)}</dd></div>
          </dl>
          {result.public_note && (
            <div className="mt-5 rounded-lg bg-neutral-100 p-3 text-sm">
              <p className="font-semibold">{t.status.note}</p>
              <p className="mt-1">{result.public_note}</p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
