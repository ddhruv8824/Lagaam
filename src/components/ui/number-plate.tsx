import { formatRegistration } from "@/lib/registration";
import { cn } from "@/lib/utils";

/** Indian number plate-inspired display (white plate, black border, IND strip). */
export function NumberPlate({ registration, size = "md", className }: { registration: string; size?: "sm" | "md" | "xl"; className?: string }) {
  const sizes = {
    sm: "text-sm px-2 py-0.5 gap-1.5",
    md: "text-lg px-3 py-1 gap-2",
    xl: "text-3xl sm:text-5xl px-4 py-2 gap-3",
  };
  return (
    <span className={cn("inline-flex items-center rounded-md border-2 border-ink bg-white font-mono font-semibold tracking-wider text-ink", sizes[size], className)}>
      <span aria-hidden className={cn("flex flex-col items-center justify-center rounded-sm bg-blue-800 font-sans font-bold leading-none text-white", size === "xl" ? "px-1.5 py-1 text-xs" : "px-1 py-0.5 text-[9px]")}>
        IND
      </span>
      <span>{formatRegistration(registration)}</span>
    </span>
  );
}
