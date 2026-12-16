import { cn } from "@/lib/utils";

const field =
  "w-full rounded-lg border-2 border-line bg-card px-3 text-base text-ink placeholder:text-neutral-400 focus:border-ink focus:outline-none aria-[invalid=true]:border-danger disabled:opacity-60";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(field, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(field, "min-h-32 py-3", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(field, "h-12 appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10", className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23141414' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...props}>
      {children}
    </select>
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-semibold text-ink", className)} {...props} />;
}

export function FieldHint({ children, id }: { children: React.ReactNode; id?: string }) {
  return <p id={id} className="mt-1.5 text-sm text-muted">{children}</p>;
}

export function FieldError({ children, id }: { children?: React.ReactNode; id?: string }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-danger">{children}</p>;
}

export function CheckRow({ className, children, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { children: React.ReactNode }) {
  return (
    <label className={cn("flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border-2 border-line bg-card p-3 has-[:checked]:border-ink has-[:checked]:bg-signal/20", className)}>
      <input type="checkbox" className="mt-0.5 size-5 shrink-0" {...props} />
      <span className="text-sm leading-snug">{children}</span>
    </label>
  );
}
