import Link from "next/link";
import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { listReportsForReview } from "@/lib/services/admin";
import { districtName } from "@/lib/config/districts";
import { violationName } from "@/lib/config/violations";
import { formatDateTime } from "@/lib/time";
import { DemoTag, Tag } from "@/components/ui/card";
import { NumberPlate } from "@/components/ui/number-plate";
import type { ReportStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUSES: (ReportStatus | "all")[] = ["pending", "needs_evidence", "approved", "rejected", "duplicate", "all"];

export default async function AdminReports({ searchParams }: PageProps<"/admin/reports">) {
  const sp = await searchParams;
  const status = (STATUSES.includes(sp.status as ReportStatus) ? sp.status : "pending") as ReportStatus | "all";
  const { db } = await getBackend();
  const reports = await listReportsForReview(db, await getSession(), status);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/reports?status=${s}`} className={cn("rounded-md border-2 px-3 py-1.5 text-sm font-semibold", s === status ? "border-ink bg-ink text-signal" : "border-line bg-card")}>{s.replace("_", " ")}</Link>
        ))}
      </div>
      {status === "pending" && <p className="mt-3 text-sm text-muted">Sorted by internal priority (category weights). Priority orders review only — it is not a finding.</p>}
      <div className="mt-4 overflow-x-auto rounded-lg border-2 border-line bg-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b-2 border-line bg-neutral-50 text-xs uppercase tracking-wide text-muted">
            <tr><th className="p-3">Ref</th><th className="p-3">Bus</th><th className="p-3">Categories</th><th className="p-3">District</th><th className="p-3">Incident</th><th className="p-3">Priority</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="p-3 font-mono text-xs">{r.tracking_id} {r.is_demo && <DemoTag />}</td>
                <td className="p-3"><NumberPlate registration={r.registration} size="sm" /></td>
                <td className="p-3"><div className="flex flex-wrap gap-1">{r.violations.map((v) => <Tag key={v}>{violationName(v)}</Tag>)}</div></td>
                <td className="p-3">{districtName(r.district)}</td>
                <td className="p-3 whitespace-nowrap">{formatDateTime(r.incident_at)}</td>
                <td className="p-3 font-mono">{r.priority}</td>
                <td className="p-3"><Link href={`/admin/reports/${r.id}`} className="font-semibold underline">Review</Link></td>
              </tr>
            ))}
            {!reports.length && <tr><td colSpan={7} className="p-6 text-center text-muted">No reports in this state.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
