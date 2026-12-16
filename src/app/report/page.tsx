import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/server";
import { ReportForm } from "@/components/report/report-form";
import { isLiveMode } from "@/lib/env";
import { normalizeRegistration } from "@/lib/registration";

export const metadata: Metadata = { title: "Report a bus" };

export default async function ReportPage({ searchParams }: PageProps<"/report">) {
  const { t } = await getDictionary();
  const sp = await searchParams;
  const reg = typeof sp.registration === "string" ? normalizeRegistration(sp.registration).slice(0, 12) : "";
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mx-auto mb-8 max-w-2xl">
        <h1 className="text-4xl font-bold sm:text-5xl">{t.report.title}</h1>
        <p className="mt-2 text-muted">{t.report.sub}</p>
      </div>
      <ReportForm initialRegistration={reg} demoMode={!isLiveMode()} />
    </div>
  );
}
