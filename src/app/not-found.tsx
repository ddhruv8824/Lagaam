import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-mono text-6xl font-bold">404</p>
      <h1 className="mt-4 text-3xl font-bold">Page not found</h1>
      <Button asChild className="mt-6"><Link href="/">Go home</Link></Button>
    </div>
  );
}
