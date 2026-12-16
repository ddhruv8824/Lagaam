"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { normalizeRegistration } from "@/lib/registration";

export function PlateSearch({ dark = false }: { dark?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const [value, setValue] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = normalizeRegistration(value);
        router.push(q ? `/buses?q=${encodeURIComponent(q)}` : "/buses");
      }}
      className="w-full max-w-xl"
    >
      <label htmlFor="plate-search" className={dark ? "mb-2 block text-sm font-semibold text-white" : "mb-2 block text-sm font-semibold"}>{t.home.plateLabel}</label>
      <div className="flex items-stretch overflow-hidden rounded-xl border-[3px] border-ink bg-white">
        <span aria-hidden className="flex w-12 flex-col items-center justify-center bg-blue-800 text-[10px] font-bold text-white">IND</span>
        <input
          id="plate-search"
          value={value}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          placeholder={t.home.platePlaceholder}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={16}
          className="min-w-0 flex-1 bg-transparent px-3 py-3 font-mono text-xl font-semibold tracking-[0.15em] placeholder:text-neutral-300 focus:outline-none sm:text-2xl"
        />
        <button type="submit" className="flex w-14 items-center justify-center bg-ink text-signal hover:bg-neutral-800" aria-label={t.common.search}>
          <Search className="size-6" />
        </button>
      </div>
    </form>
  );
}
