import { COMPLAINT_FILED, INVOLVEMENT } from "@/lib/config/labels";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { getReportDetail } from "@/lib/services/admin";
import { heuristicDuplicateDetector } from "@/lib/ai";
import { districtName } from "@/lib/config/districts";
import { violationName } from "@/lib/config/violations";
import { busTypeName } from "@/lib/config/bus-types";
import { formatDateTime } from "@/lib/time";
import { withBase } from "@/lib/utils";
import { evidenceAction, moderateAction } from "../../../actions";
import { Flash } from "@/components/admin/flash";
import { Button } from "@/components/ui/button";
import { Card, DemoTag, Notice, Tag } from "@/components/ui/card";
import { Label, Select, Textarea } from "@/components/ui/form-controls";
import { NumberPlate } from "@/components/ui/number-plate";

export default async function ReportDetail({ params, searchParams }: PageProps<"/admin/reports/[id]">) {
  const { id } = await params;
  const { db } = await getBackend();
  const d = await getReportDetail(db, await getSession(), id);
  if (!d) notFound();
  const { report: r, evidence, duplicates } = d;
  const sims = await Promise.all(duplicates.map((x) => heuristicDuplicateDetector.similarity(r, x)));

  return (
    <div>
      <Flash searchParams={searchParams} />
      <Link href="/admin/reports" className="text-sm underline">← Queue</Link>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <code className="font-mono font-semibold">{r.tracking_id}</code>
              <Tag tone={r.status === "approved" ? "green" : r.status === "rejected" ? "red" : "yellow"}>{r.status}</Tag>
              {r.is_demo && <DemoTag />}
            </div>
            <div className="mt-3"><NumberPlate registration={r.registration} /></div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-muted">Bus type</dt><dd>{busTypeName(r.bus_type)}</dd></div>
              <div><dt className="text-muted">Operator (reported)</dt><dd>{r.operator_text ?? "—"}</dd></div>
              <div><dt className="text-muted">District</dt><dd>{districtName(r.district)}</dd></div>
              <div><dt className="text-muted">Location</dt><dd>{r.location}</dd></div>
              <div><dt className="text-muted">Incident (IST)</dt><dd>{formatDateTime(r.incident_at)}</dd></div>
              <div><dt className="text-muted">Submitted</dt><dd>{formatDateTime(r.created_at)}</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-1">{r.violations.map((v) => <Tag key={v} tone="red">{violationName(v)}</Tag>)}</div>
            <h3 className="mt-4 text-sm font-semibold">Description (private until approved)</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm">{r.description}</p>
            <div className="mt-4 rounded-md bg-neutral-100 p-3 text-xs">
              <p><strong>Reporter (private):</strong> {r.reporter_name} · {r.reporter_contact} · {r.hide_identity ? "identity hidden publicly" : "first name may be shown"}</p>
              <p className="mt-1">Involvement: {INVOLVEMENT[r.involvement]?.en ?? r.involvement} · Prior complaint: {COMPLAINT_FILED[r.complaint_filed]?.en ?? r.complaint_filed}</p>
              <p className="mt-1">First-hand: {r.first_hand ? "yes" : "no"} · Consent: {r.consent ? "yes" : "no"} · Submitter hash: <code>{r.submitter_hash.slice(0, 10)}…</code></p>
            </div>
            <p className="mt-3 text-xs text-muted">Bus priority score (reviewed, de-duplicated): {d.busScore} · independent reviewed incidents: {d.busReviewed}</p>
          </Card>

          <Card className="p-5">
            <h2 className="text-lg font-bold">Evidence viewer ({evidence.length})</h2>
            {!evidence.length && <p className="mt-2 text-sm text-muted">No files attached.</p>}
            <ul className="mt-3 space-y-4">
              {evidence.map((e) => (
                <li key={e.id} className="rounded-lg border-2 border-line p-3">
                  {e.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={withBase(`/api/evidence/${e.id}?view=private`)} alt={`Original evidence ${e.original_name}`} className="max-h-96 w-full rounded object-contain bg-neutral-100" />
                  ) : (
                    <video src={withBase(`/api/evidence/${e.id}?view=private`)} controls className="max-h-96 w-full rounded bg-ink" />
                  )}
                  <p className="mt-2 text-xs text-muted">{e.original_name} · {e.mime_type} · {(e.size_bytes / 1048576).toFixed(1)} MB · {e.is_public ? "PUBLISHED" : "private"}</p>
                  <form action={evidenceAction} className="mt-2 flex flex-wrap items-center gap-3">
                    <input type="hidden" name="report_id" value={r.id} />
                    <input type="hidden" name="evidence_id" value={e.id} />
                    {e.is_public ? (
                      <><input type="hidden" name="publish" value="0" /><Button size="sm" variant="outline">Unpublish</Button></>
                    ) : (
                      <>
                        <input type="hidden" name="publish" value="1" />
                        <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="redaction_confirmed" required className="size-4" />Faces, other plates & personal details are not visible / redacted</label>
                        <Button size="sm" variant="dark" disabled={r.status !== "approved"}>Publish</Button>
                      </>
                    )}
                  </form>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">Evidence can be published only for approved reports. Automated blurring is a future AI integration point (see README).</p>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-lg font-bold">Moderate</h2>
            <form action={moderateAction} className="mt-3 space-y-3">
              <input type="hidden" name="report_id" value={r.id} />
              <div>
                <Label htmlFor="public_summary">Public summary (used if approved — remove any personal details)</Label>
                <Textarea id="public_summary" name="public_summary" defaultValue={r.public_summary ?? r.description} maxLength={500} />
              </div>
              <div>
                <Label htmlFor="note">Moderator note (shown to reporter for reject / more-evidence)</Label>
                <Textarea id="note" name="note" defaultValue={r.moderator_note ?? ""} className="min-h-20" />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                <Button name="action" value="approve" variant="success">Approve</Button>
                <Button name="action" value="request_evidence" variant="outline">Need evidence</Button>
                <Button name="action" value="reject" variant="danger">Reject</Button>
              </div>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="text-lg font-bold">Duplicate detection</h2>
            <p className="text-xs text-muted">Same bus, incident within the duplicate window. Merging makes the reports count as one incident.</p>
            {duplicates.length ? (
              <form action={moderateAction} className="mt-3 space-y-3">
                <input type="hidden" name="report_id" value={r.id} />
                <input type="hidden" name="action" value="merge_duplicate" />
                <ul className="space-y-2 text-sm">
                  {duplicates.map((x, i) => (
                    <li key={x.id} className="rounded border border-line p-2">
                      <Link className="font-mono underline" href={`/admin/reports/${x.id}`}>{x.tracking_id}</Link> · {x.status} · {formatDateTime(x.incident_at)} · similarity {sims[i]}
                    </li>
                  ))}
                </ul>
                <Label htmlFor="duplicate_of">Merge this report into</Label>
                <Select id="duplicate_of" name="duplicate_of">
                  {duplicates.map((x) => <option key={x.id} value={x.id}>{x.tracking_id}</option>)}
                </Select>
                <Button variant="outline" className="w-full">Merge as duplicate</Button>
              </form>
            ) : (
              <Notice tone="neutral" className="mt-3">No likely duplicates found.</Notice>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
