import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/server";
import { logoutAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/card";

export const metadata = { title: "Admin", robots: { index: false } };

const NAV = [
  ["/admin", "Overview"],
  ["/admin/reports?status=pending", "Reports"],
  ["/admin/buses", "Buses"],
  ["/admin/accidents", "Accidents"],
  ["/admin/corrections", "Corrections"],
  ["/admin/good-deeds", "Good deeds"],
  ["/admin/complaints", "Escalation"],
  ["/admin/logs", "Audit log"],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Moderation</h1>
          <Tag tone="dark">{session.role}</Tag>
          <span className="text-sm text-muted">{session.label}</span>
        </div>
        <form action={logoutAction}><Button variant="outline" size="sm">Sign out</Button></form>
      </div>
      <nav aria-label="Admin" className="mt-4 flex gap-1 overflow-x-auto pb-2">
        {NAV.map(([href, label]) => (
          <Link key={href} href={href} className="whitespace-nowrap rounded-md border-2 border-line bg-card px-3 py-2 text-sm font-semibold hover:border-ink">{label}</Link>
        ))}
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}
