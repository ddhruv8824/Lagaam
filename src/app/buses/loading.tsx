import { Card, Skeleton } from "@/components/ui/card";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-12 w-72" />
      <Skeleton className="mt-3 h-5 w-full max-w-xl" />
      <Skeleton className="mt-6 h-48 w-full" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="p-5">
            <Skeleton className="h-8 w-44" />
            <Skeleton className="mt-4 h-4 w-32" />
            <Skeleton className="mt-3 h-6 w-48" />
            <Skeleton className="mt-6 h-12 w-full" />
          </Card>
        ))}
      </div>
    </div>
  );
}
