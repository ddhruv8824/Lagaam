import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { listAccidents } from "@/lib/services/public";
import { DISTRICTS, districtName } from "@/lib/config/districts";
import { formatDateTime } from "@/lib/time";
import { accidentAction, deleteAccidentAction } from "../../actions";
import { Flash } from "@/components/admin/flash";
import { Button } from "@/components/ui/button";
import { Card, DemoTag, Notice, Tag } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/form-controls";
import { hasRole } from "@/lib/auth/session";

export default async function AdminAccidents({ searchParams }: PageProps<"/admin/accidents">) {
  const { db } = await getBackend();
  const session = await getSession();
  const items = await listAccidents(db);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <Flash searchParams={searchParams} />
        <Card className="p-5">
          <h2 className="text-lg font-bold">Add incident or source</h2>
          <Notice className="mt-2 text-xs">Only enter facts from a cited, real source. Never generate accident records with AI. If an incident of the same type in the same district within 12 hours exists, the source is attached to it instead of creating a duplicate.</Notice>
          <form action={accidentAction} className="mt-4 space-y-3">
            <div><Label htmlFor="title">Title</Label><Input id="title" name="title" required /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label htmlFor="incident_type">Type</Label><Select id="incident_type" name="incident_type"><option value="accident">Accident</option><option value="unsafe_driving">Unsafe driving</option><option value="other">Other</option></Select></div>
              <div><Label htmlFor="district">District</Label><Select id="district" name="district" required>{DISTRICTS.map((d) => <option key={d.code} value={d.code}>{d.en}</option>)}</Select></div>
            </div>
            <div><Label htmlFor="location">Location</Label><Input id="location" name="location" required /></div>
            <div><Label htmlFor="occurred_at">Occurred at (IST)</Label><Input id="occurred_at" name="occurred_at" type="datetime-local" required /></div>
            <div><Label htmlFor="description">Description (from source)</Label><Textarea id="description" name="description" required /></div>
            <div><Label htmlFor="verification">Verification</Label><Select id="verification" name="verification"><option value="unverified">Unverified</option><option value="source_verified">Source verified</option><option value="officially_confirmed">Officially confirmed</option><option value="disputed">Disputed</option></Select></div>
            <fieldset className="space-y-2 rounded-lg border-2 border-line p-3">
              <legend className="px-1 text-sm font-semibold">Source</legend>
              <Input name="source_url" type="url" placeholder="https://…" required aria-label="Source URL" />
              <Input name="source_publisher" placeholder="Publisher" required aria-label="Publisher" />
              <Input name="source_title" placeholder="Article / bulletin title" required aria-label="Source title" />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="source_is_official" className="size-4" />Official source (police / government)</label>
            </fieldset>
            <fieldset className="space-y-2 rounded-lg border-2 border-line p-3">
              <legend className="px-1 text-sm font-semibold">Casualties (optional)</legend>
              <div className="grid grid-cols-2 gap-2"><Input name="deaths" type="number" min={0} placeholder="Deaths" aria-label="Deaths" /><Input name="injuries" type="number" min={0} placeholder="Injured" aria-label="Injured" /></div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="casualties_from_source" className="size-4" />These figures are stated in the source above</label>
            </fieldset>
            <Button variant="dark" className="w-full">Save</Button>
          </form>
        </Card>
      </div>
      <div className="space-y-3">
        {items.map((a) => (
          <Card key={a.id} className="p-4">
            <div className="flex flex-wrap items-center gap-2"><Tag>{a.verification}</Tag>{a.is_demo && <DemoTag />}<span className="text-xs text-muted">{formatDateTime(a.occurred_at)} · {districtName(a.district)}</span></div>
            <p className="mt-2 font-semibold">{a.title}</p>
            <p className="text-xs text-muted">{a.sources.length} grouped source(s){a.casualties ? ` · casualties sourced from ${a.casualties.source.publisher}` : ""}</p>
            {hasRole(session, "admin") && (
              <form action={deleteAccidentAction} className="mt-2"><input type="hidden" name="id" value={a.id} /><Button size="sm" variant="ghost" className="text-danger">Delete</Button></form>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
