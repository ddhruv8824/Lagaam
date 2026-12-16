import Link from "next/link";
import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { hasRole } from "@/lib/auth/session";
import { escalationCandidates } from "@/lib/services/admin";
import { canSend } from "@/lib/services/escalation-email";
import { approveComplaintAction, draftComplaintAction } from "../../actions";
import { Flash } from "@/components/admin/flash";
import { ComplaintTools } from "@/components/admin/complaint-tools";
import { Button } from "@/components/ui/button";
import { Card, Notice, Tag } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/form-controls";
import { NumberPlate } from "@/components/ui/number-plate";
import { formatDateTime } from "@/lib/time";
import { districtName } from "@/lib/config/districts";

export default async function AdminComplaints({ searchParams }: PageProps<"/admin/complaints">) {
  const sp = await searchParams;
  const { db } = await getBackend();
  const session = await getSession();
  const isAdmin = hasRole(session, "admin");
  const [candidates, complaints, buses] = await Promise.all([escalationCandidates(db, session), db.select("authority_complaints"), db.select("buses")]);
  const reg = new Map(buses.map((b) => [b.id, b.registration]));
  const open = complaints.find((c) => c.id === sp.open);
  complaints.sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div>
      <Flash searchParams={searchParams} />
      <Notice className="mb-6 text-sm">Complaints are never sent automatically. Sending requires admin approval, a verified recipient and a recorded basis for sharing evidence. Email delivery is a prepared interface only in this MVP — copy or download and send through the official channel.</Notice>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
        <div className="space-y-6">
          <section>
            <h2 className="text-lg font-bold">Flagged buses</h2>
            <div className="mt-3 space-y-2">
              {candidates.map((c) => (
                <Card key={c.bus.id} className="flex items-center justify-between gap-2 p-3">
                  <div><NumberPlate registration={c.bus.registration} size="sm" /><p className="mt-1 text-xs text-muted">{c.independent} independent · score {c.score}</p></div>
                  {isAdmin && (
                    <form action={draftComplaintAction}><input type="hidden" name="bus_id" value={c.bus.id} /><Button size="sm" variant="dark">Draft</Button></form>
                  )}
                </Card>
              ))}
              {!candidates.length && <p className="text-sm text-muted">None.</p>}
            </div>
          </section>
          <section>
            <h2 className="text-lg font-bold">Drafts & approved</h2>
            <ul className="mt-3 space-y-2">
              {complaints.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/complaints?open=${c.id}`} className="flex items-center justify-between rounded-lg border-2 border-line bg-card p-3 text-sm hover:border-ink">
                    <span className="font-mono">{reg.get(c.bus_id)}</span><Tag tone={c.status === "approved" ? "green" : "yellow"}>{c.status}</Tag><span className="text-xs text-muted">{formatDateTime(c.created_at)}</span>
                  </Link>
                </li>
              ))}
              {!complaints.length && <li className="text-sm text-muted">No complaints drafted.</li>}
            </ul>
          </section>
        </div>

        {open ? (
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Complaint — {districtName(open.district)}</h2>
              <ComplaintTools text={open.body} filename={`lagaam-complaint-${reg.get(open.bus_id)}-${open.created_at.slice(0, 10)}.txt`} />
            </div>
            <pre className="mt-3 max-h-[480px] overflow-auto whitespace-pre-wrap rounded-lg bg-neutral-100 p-4 font-mono text-xs leading-relaxed">{open.body}</pre>
            <p className="mt-2 text-xs text-muted">References: {open.report_ids.length} reports</p>
            {isAdmin && open.status === "draft" && (
              <form action={approveComplaintAction} className="mt-4 space-y-3 border-t-2 border-line pt-4">
                <input type="hidden" name="id" value={open.id} />
                <div><Label htmlFor="recipient_email">Recipient (official address)</Label><Input id="recipient_email" name="recipient_email" type="email" required /></div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="recipient_verified" className="size-4" required />I have verified this recipient from an official government source</label>
                <div><Label htmlFor="sharing_basis">Basis for sharing evidence</Label><Textarea id="sharing_basis" name="sharing_basis" className="min-h-20" required placeholder="e.g. Reporter consent obtained at submission; summary shared for road-safety enforcement review." /></div>
                <Button variant="dark">Approve complaint</Button>
              </form>
            )}
            {open.status === "approved" && (
              <div className="mt-4 border-t-2 border-line pt-4 text-sm">
                <p>Approved for <strong>{open.recipient_email}</strong>. Basis: {open.sharing_basis}</p>
                <Button className="mt-3" variant="outline" disabled title={canSend(open).ok ? "Email transport not configured in MVP" : canSend(open).reason}>Send by email (not enabled in MVP)</Button>
              </div>
            )}
          </Card>
        ) : (
          <Card className="p-8 text-center text-muted">Select or draft a complaint.</Card>
        )}
      </div>
    </div>
  );
}
