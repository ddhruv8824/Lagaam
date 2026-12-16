import { Notice } from "@/components/ui/card";

export async function Flash({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  if (typeof sp.error === "string") return <Notice tone="red" className="mb-4"><p role="alert">Action failed: {sp.error}</p></Notice>;
  if (sp.ok === "grouped") return <Notice tone="neutral" className="mb-4 border-go"><p role="status">Source attached to an existing incident (grouped, not duplicated).</p></Notice>;
  if (sp.ok) return <Notice tone="neutral" className="mb-4 border-go"><p role="status">Saved. Action recorded in the audit log.</p></Notice>;
  return null;
}
