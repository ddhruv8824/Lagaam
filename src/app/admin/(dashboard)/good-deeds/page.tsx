import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { goodDeedAction } from "../../actions";
import { Flash } from "@/components/admin/flash";
import { Button } from "@/components/ui/button";
import { Card, DemoTag, Tag } from "@/components/ui/card";
import { Textarea } from "@/components/ui/form-controls";
import { formatDateTime } from "@/lib/time";
import { formatRegistration } from "@/lib/registration";
import { hasRole } from "@/lib/auth/session";
import { GOOD_DEED_LABELS } from "@/lib/config/labels";
import { districtName } from "@/lib/config/districts";

export default async function AdminGoodDeeds({ searchParams }: PageProps<"/admin/good-deeds">) {
  const session = await getSession();
  if (!hasRole(session, "moderator")) return null;
  const { db } = await getBackend();
  const items = await db.select("good_deeds");
  items.sort((a, b) => Number(a.status !== "pending") - Number(b.status !== "pending") || b.created_at.localeCompare(a.created_at));
  return (
    <div>
      <Flash searchParams={searchParams} />
      <p className="mb-4 text-sm text-muted">Approve only notes about the bus and crew’s actions. Edit out phone numbers, names of crew members or other personal details before approving.</p>
      <div className="space-y-3">
        {items.map((g) => (
          <Card key={g.id} className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone={g.status === "pending" ? "yellow" : g.status === "approved" ? "green" : "neutral"}>{g.status}</Tag>
              <span className="font-mono text-sm font-semibold">{formatRegistration(g.registration)}</span>
              {g.is_demo && <DemoTag />}
              <span className="text-xs text-muted">{districtName(g.district)} · {g.location}</span>
              <span className="ml-auto text-xs text-muted">{formatDateTime(g.created_at)}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {g.deeds.map((d) => <Tag key={d} tone="green">{GOOD_DEED_LABELS[d].en}</Tag>)}
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{g.note}</p>
            <p className="mt-1 text-xs text-muted">From {g.reporter_name} · {g.reporter_contact} (private)</p>
            {g.status === "pending" && (
              <form action={goodDeedAction} className="mt-3 space-y-2">
                <input type="hidden" name="id" value={g.id} />
                <Textarea name="note" defaultValue={g.note} aria-label="Public text (edit to remove personal details)" className="min-h-20" />
                <div className="flex gap-2">
                  <Button name="status" value="approved" size="sm" variant="success">Approve & publish</Button>
                  <Button name="status" value="rejected" size="sm" variant="outline">Reject</Button>
                </div>
              </form>
            )}
          </Card>
        ))}
        {!items.length && <p className="text-muted">No good deeds yet.</p>}
      </div>
    </div>
  );
}
