import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/server";
import { BachkeChalo } from "@/components/game/bachke-chalo";

export const metadata: Metadata = { title: "Bachke Chalo! — game" };

export default async function GamePage() {
  const { t } = await getDictionary();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-danger">{t.home.gameKicker}</p>
      <h1 className="text-4xl font-bold">{t.home.gameTitle}</h1>
      <p className="mt-2 text-neutral-700">{t.home.gameSub}</p>
      <div className="mt-8">
        <BachkeChalo />
      </div>
      <p className="mx-auto mt-8 max-w-md rounded-lg border-2 border-ink bg-signal p-4 text-center text-sm font-semibold">{t.home.safety}</p>
    </div>
  );
}
