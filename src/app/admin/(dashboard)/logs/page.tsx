import { getBackend } from "@/lib/data";
import { getSession } from "@/lib/auth/server";
import { hasRole } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/time";

export default async function AdminLogs() {
  const session = await getSession();
  if (!hasRole(session, "moderator")) return null;
  const { db } = await getBackend();
  const logs = (await db.select("moderation_logs")).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 500);
  return (
    <div className="overflow-x-auto rounded-lg border-2 border-line bg-card">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b-2 border-line bg-neutral-50 text-xs uppercase text-muted">
          <tr><th className="p-3">Time (IST)</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Entity</th><th className="p-3">Note</th></tr>
        </thead>
        <tbody>
          {logs.map((l) => (
            <tr key={l.id} className="border-b border-line">
              <td className="p-3 whitespace-nowrap font-mono text-xs">{formatDateTime(l.created_at)}</td>
              <td className="p-3">{l.actor_label}</td>
              <td className="p-3 font-semibold">{l.action}</td>
              <td className="p-3 font-mono text-xs">{l.entity}:{l.entity_id.slice(0, 8)}</td>
              <td className="max-w-sm truncate p-3 text-muted">{l.note}</td>
            </tr>
          ))}
          {!logs.length && <tr><td colSpan={5} className="p-6 text-center text-muted">No moderation actions recorded yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
