import Link from "next/link";
import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { adminOverview, escalationCandidates } from "@/lib/services/admin";
import { getPublicStats } from "@/lib/services/public";
import { Card } from "@/components/ui/card";
import { NumberPlate } from "@/components/ui/number-plate";
import { formatDateTime } from "@/lib/time";

export default async function AdminHome() {
  const { db } = await getBackend();
  const session = await getSession();
  const [o, flagged, stats] = await Promise.all([adminOverview(db, session), escalationCandidates(db, session), getPublicStats(db)]);
  const tiles = [
    ["Pending", o.pending, "/admin/reports?status=pending"],
    ["Needs evidence", o.needsEvidence, "/admin/reports?status=needs_evidence"],
    ["Reviewed", o.approved, "/admin/reports?status=approved"],
    ["Rejected", o.rejected, "/admin/reports?status=rejected"],
    ["Merged duplicates", o.duplicates, "/admin/reports?status=duplicate"],
    ["Open corrections", o.openCorrections, "/admin/corrections"],
  ] as const;
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map(([label, n, href], i) => (
          <Link key={label} href={href}><Card className={`p-4 hover:border-ink ${i === 0 ? "border-ink bg-signal" : ""}`}><p className="font-display text-3xl font-bold">{n}</p><p className="text-sm">{label}</p></Card></Link>
        ))}
      </div>
      <section>
        <h2 className="text-xl font-bold">Platform statistics</h2>
        <p className="mt-1 text-sm text-muted">{stats.totalReports} reports · {stats.uniqueBuses} buses · {stats.accidents24h} accidents in 24h · {o.complaints} complaint drafts</p>
      </section>
      <section>
        <h2 className="text-xl font-bold">Flagged for escalation review</h2>
        <p className="text-sm text-muted">Buses with multiple independent, evidence-supported, reviewed reports. Flagging is a prompt for human review, not a finding.</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {flagged.length ? flagged.map((f) => (
            <Card key={f.bus.id} className="flex items-center justify-between gap-3 p-4">
              <div><NumberPlate registration={f.bus.registration} size="sm" /><p className="mt-1 text-xs text-muted">{f.independent} independent incidents · priority {f.score}</p></div>
              <Link href="/admin/complaints" className="text-sm font-semibold underline">Draft complaint</Link>
            </Card>
          )) : <p className="text-sm text-muted">No buses meet the threshold.</p>}
        </div>
      </section>
      <section>
        <h2 className="text-xl font-bold">Recent moderation activity</h2>
        <ul className="mt-3 divide-y divide-line rounded-lg border-2 border-line bg-card text-sm">
          {o.recentLogs.slice(0, 10).map((l) => (
            <li key={l.id} className="flex flex-wrap gap-2 px-4 py-2"><span className="font-mono text-xs text-muted">{formatDateTime(l.created_at)}</span><strong>{l.actor_label}</strong><span>{l.action}</span><span className="text-muted">{l.entity}</span></li>
          ))}
          {!o.recentLogs.length && <li className="px-4 py-3 text-muted">No actions yet.</li>}
        </ul>
      </section>
    </div>
  );
}
