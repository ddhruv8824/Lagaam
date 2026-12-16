import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { correctionAction } from "../../actions";
import { Flash } from "@/components/admin/flash";
import { Button } from "@/components/ui/button";
import { Card, Tag } from "@/components/ui/card";
import { Input } from "@/components/ui/form-controls";
import { formatDateTime } from "@/lib/time";
import { formatRegistration } from "@/lib/registration";
import { hasRole } from "@/lib/auth/session";

export default async function AdminCorrections({ searchParams }: PageProps<"/admin/corrections">) {
  const session = await getSession();
  if (!hasRole(session, "moderator")) return null;
  const { db } = await getBackend();
  const [items, buses] = await Promise.all([db.select("correction_requests"), db.select("buses")]);
  const reg = new Map(buses.map((b) => [b.id, b.registration]));
  items.sort((a, b) => Number(a.status !== "open") - Number(b.status !== "open") || b.created_at.localeCompare(a.created_at));
  return (
    <div>
      <Flash searchParams={searchParams} />
      <div className="space-y-3">
        {items.map((c) => (
          <Card key={c.id} className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone={c.status === "open" ? "yellow" : "neutral"}>{c.status}</Tag>
              <Tag>{c.kind}</Tag>
              {c.bus_id && <span className="font-mono text-sm">{formatRegistration(reg.get(c.bus_id) ?? "")}</span>}
              {c.report_tracking_id && <span className="font-mono text-xs">{c.report_tracking_id}</span>}
              <span className="ml-auto text-xs text-muted">{formatDateTime(c.created_at)}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{c.message}</p>
            <p className="mt-1 text-xs text-muted">From {c.requester_name} · {c.requester_contact} (private)</p>
            {c.status === "open" ? (
              <form action={correctionAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input type="hidden" name="id" value={c.id} />
                <Input name="note" placeholder="Resolution note (required)" required className="h-10" aria-label="Resolution note" />
                <Button name="status" value="resolved" size="sm" variant="success" className="h-10">Resolve</Button>
                <Button name="status" value="rejected" size="sm" variant="outline" className="h-10">Reject</Button>
              </form>
            ) : (
              <p className="mt-2 text-sm"><strong>Resolution:</strong> {c.resolution_note}</p>
            )}
          </Card>
        ))}
        {!items.length && <p className="text-muted">No requests.</p>}
      </div>
    </div>
  );
}
