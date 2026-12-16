import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[var(--radius-card)] border-2 border-line bg-card", className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-neutral-200", className)} />;
}

export function Tag({ className, tone = "neutral", ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "yellow" | "red" | "green" | "dark" }) {
  const tones = {
    neutral: "border-line bg-neutral-50 text-neutral-700",
    yellow: "border-ink bg-signal text-ink",
    red: "border-danger/30 bg-red-50 text-danger",
    green: "border-go/30 bg-green-50 text-go",
    dark: "border-ink bg-ink text-white",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold", tones[tone], className)} {...props} />;
}

export function DemoTag({ label = "DEMO" }: { label?: string }) {
  return <Tag tone="dark" className="font-mono tracking-wider" title="Fictional demonstration record">{label}</Tag>;
}

export function Notice({ tone = "yellow", className, children }: { tone?: "yellow" | "red" | "neutral"; className?: string; children: React.ReactNode }) {
  const tones = {
    yellow: "border-ink bg-signal/25",
    red: "border-danger bg-red-50 text-red-900",
    neutral: "border-line bg-card",
  };
  return <div className={cn("rounded-lg border-2 p-4 text-sm", tones[tone], className)}>{children}</div>;
}
