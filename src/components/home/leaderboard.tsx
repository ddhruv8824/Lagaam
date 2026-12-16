"use client";
import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { formatRegistration, normalizeRegistration } from "@/lib/registration";
import { NICKNAMES } from "@/lib/config/labels";
import { violationName } from "@/lib/config/violations";
import type { HomeBus } from "@/lib/services/home";
import { DemoTag } from "@/components/ui/card";

export function Leaderboard({ rows }: { rows: HomeBus[] }) {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const nq = normalizeRegistration(q);
  const shown = rows.map((r, i) => ({ ...r, rank: i + 1 })).filter((r) => !nq || r.registration.includes(nq));
  return (
    <div className="overflow-hidden rounded-2xl border-[3px] border-ink bg-card shadow-[6px_6px_0_#141414]">
      <div className="flex flex-wrap items-center gap-3 border-b-[3px] border-ink bg-signal p-3">
        <label htmlFor="lb-search" className="sr-only">{t.home.leaderSearch}</label>
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border-2 border-ink bg-white px-3">
          <Search className="size-4 shrink-0" aria-hidden />
          <input
            id="lb-search"
            value={q}
            onChange={(e) => setQ(e.target.value.toUpperCase())}
            placeholder={t.home.leaderSearch}
            autoComplete="off"
            className="h-11 min-w-0 flex-1 bg-transparent font-mono text-base font-semibold tracking-wider focus:outline-none"
          />
        </div>
      </div>
      <table className="w-full text-left text-sm">
        <thead className="bg-ink text-xs uppercase tracking-wider text-signal">
          <tr>
            <th scope="col" className="w-14 px-3 py-2">{t.home.leaderRank}</th>
            <th scope="col" className="px-3 py-2">{t.home.leaderBus}</th>
            <th scope="col" className="hidden px-3 py-2 sm:table-cell">{t.home.leaderTop}</th>
            <th scope="col" className="w-20 px-3 py-2 text-right">{t.home.leaderCount}</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id} className="border-t-2 border-line odd:bg-paper/60">
              <td className="px-3 py-3">
                <span className={`flex size-9 items-center justify-center rounded-full border-2 border-ink font-display text-base font-bold ${r.rank === 1 ? "bg-danger text-white" : r.rank <= 3 ? "bg-signal" : "bg-white"}`}>
                  {r.rank}
                </span>
              </td>
              <td className="px-3 py-3">
                <Link href={`/buses/${r.registration}`} className="font-mono text-base font-semibold tracking-wider underline-offset-4 hover:underline">
                  {formatRegistration(r.registration)}
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  {r.operator}
                  {r.is_demo && <DemoTag label={t.common.demo} />}
                </div>
                {r.topViolation && <div className="mt-1 text-xs font-semibold sm:hidden">{NICKNAMES[r.topViolation]}</div>}
              </td>
              <td className="hidden px-3 py-3 sm:table-cell">
                {r.topViolation && (
                  <>
                    <span className="font-display font-bold">{NICKNAMES[r.topViolation]}</span>
                    <span className="block text-xs text-muted">{violationName(r.topViolation, locale)}</span>
                  </>
                )}
              </td>
              <td className="px-3 py-3 text-right font-display text-2xl font-bold">{r.reviewed}</td>
            </tr>
          ))}
          {!shown.length && (
            <tr>
              <td colSpan={4} className="px-3 py-8 text-center text-muted">{t.home.leaderEmpty}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
