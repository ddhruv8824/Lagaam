import type { Metadata } from "next";
import { Heart } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { Card } from "@/components/ui/card";
import { GoodDeedForm } from "@/components/good/good-deed-form";
import { BusArt } from "@/components/art/bus-art";

export const metadata: Metadata = { title: "Praise a bus" };

export default async function GoodDeedPage() {
  const { t } = await getDictionary();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-4">
        <BusArt registration="RJ00GOOD01" busType="sleeper" led="SHABAASH!" className="h-24 w-auto shrink-0" />
        <div>
          <p className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-[0.2em] text-go"><Heart className="size-4" aria-hidden /> Shabaash</p>
          <h1 className="text-3xl font-bold sm:text-4xl">{t.good.title}</h1>
        </div>
      </div>
      <p className="mt-3 text-neutral-700">{t.good.sub}</p>
      <Card className="mt-6 p-5 sm:p-6">
        <GoodDeedForm />
      </Card>
    </div>
  );
}
