import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { Card, Notice } from "@/components/ui/card";
import { getSession, DEMO_ACCOUNTS } from "@/lib/auth/server";
import { isLiveMode } from "@/lib/env";

export const metadata: Metadata = { title: "Moderator login", robots: { index: false } };

export default async function LoginPage() {
  if (await getSession()) redirect("/admin");
  const demo = !isLiveMode();
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Moderator login</h1>
      <p className="mt-1 text-sm text-muted">Restricted to LAGAAM moderators and administrators.</p>
      <Card className="mt-6 p-6"><LoginForm /></Card>
      {demo && (
        <Notice className="mt-4">
          <p className="font-semibold">Demo credentials</p>
          <ul className="mt-1 space-y-0.5 font-mono text-xs">
            {DEMO_ACCOUNTS.map((a) => <li key={a.email}>{a.email} ({a.role})</li>)}
          </ul>
          <p className="mt-1 text-xs">Password: value of <code>DEMO_ADMIN_PASSWORD</code> (default <code>lagaam-demo</code>).</p>
        </Notice>
      )}
    </div>
  );
}
