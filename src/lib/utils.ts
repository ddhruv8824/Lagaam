import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix the configured basePath for raw fetch()/<a> URLs (next/link does this itself). */
export function withBase(path: string): string {
  return `${BASE}${path}`;
}

export function randomId(prefix = ""): string {
  return prefix + crypto.randomUUID();
}

/** Human-friendly tracking IDs, e.g. LGM-7K3Q-9XPA (no ambiguous chars). */
export function generateTrackingId(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `LGM-${chars.slice(0, 4)}-${chars.slice(4)}`;
}
