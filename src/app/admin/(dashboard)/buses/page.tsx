import Link from "next/link";
import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { hasRole } from "@/lib/auth/session";
import { listBusesAdmin } from "@/lib/services/admin";
import { busTypeName } from "@/lib/config/bus-types";
import { updateBusAction } from "../../actions";
import { Flash } from "@/components/admin/flash";
import { Button } from "@/components/ui/button";
import { Card, DemoTag } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form-controls";
import { NumberPlate } from "@/components/ui/number-plate";

export default async function AdminBuses({ searchParams }: PageProps<"/admin/buses">) {
  const { db } = await getBackend();
  const session = await getSession();
  const buses = await listBusesAdmin(db, session);
  const canEdit = hasRole(session, "admin");
  return (
    <div>
      <Flash searchParams={searchParams} />
      <p className="text-sm text-muted">Sorted by internal priority score (approved, de-duplicated reports × category weights). Used to prioritise review and escalation only.</p>
      <div className="mt-4 space-y-3">
        {buses.map((b) => (
          <Card key={b.id} className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <NumberPlate registration={b.registration} size="sm" />
              {b.is_demo && <DemoTag />}
              <span className="text-sm text-muted">{busTypeName(b.bus_type)}</span>
              <span className="ml-auto font-mono text-sm">score {b.score} · reviewed {b.reviewed} · total {b.total} · pending {b.pending}</span>
              <Link href={`/buses/${b.registration}`} className="text-sm underline">Public profile</Link>
            </div>
            {canEdit && (
              <form action={updateBusAction} className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_2fr_auto]">
                <input type="hidden" name="id" value={b.id} />
                <Input name="operator" defaultValue={b.operator ?? ""} placeholder="Operator" aria-label="Operator" className="h-10" />
                <Select name="official_ack_status" defaultValue={b.official_ack_status} aria-label="Official acknowledgement" className="h-10">
                  <option value="none">No acknowledgement</option>
                  <option value="submitted">Complaint submitted</option>
                  <option value="acknowledged">Acknowledged</option>
                  <option value="action_reported">Action reported</option>
                </Select>
                <Input name="official_ack_note" defaultValue={b.official_ack_note ?? ""} placeholder="Public note on acknowledgement" aria-label="Acknowledgement note" className="h-10" />
                <Button size="sm" variant="dark" className="h-10">Save</Button>
              </form>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
