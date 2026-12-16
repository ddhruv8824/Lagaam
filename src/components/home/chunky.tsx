import Link from "next/link";
import { cn } from "@/lib/utils";

const tones = {
  red: "bg-danger text-white",
  yellow: "bg-signal text-ink",
  green: "bg-go text-white",
  white: "bg-white text-ink",
  dark: "bg-ink text-white",
};

/** Big tactile button with a hard offset shadow that "presses" on click. */
export function ChunkyLink({ href, tone = "yellow", className, children }: { href: string; tone?: keyof typeof tones; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border-[3px] border-ink px-5 py-3 text-center font-display text-lg font-bold leading-tight shadow-[5px_5px_0_#141414] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[7px_7px_0_#141414] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none",
        tones[tone],
        className,
      )}
    >
      {children}
    </Link>
  );
}
