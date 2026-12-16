export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span aria-hidden className="flex h-8 w-5 flex-col items-center justify-between rounded-md bg-ink p-1">
        <span className="size-2 rounded-full bg-danger" />
        <span className="size-2 rounded-full bg-signal" />
        <span className="size-2 rounded-full bg-go" />
      </span>
      <span className="font-display text-xl font-bold tracking-tight">LAGAAM</span>
    </span>
  );
}
