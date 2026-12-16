import { UPLOAD_LIMITS } from "../config/site";

/** Detect real MIME type from magic bytes — never trust the client's claim. */
export function sniffMime(head: Uint8Array): string | null {
  const b = head;
  const str = (start: number, len: number) => String.fromCharCode(...b.slice(start, start + len));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && str(1, 3) === "PNG") return "image/png";
  if (str(0, 4) === "RIFF" && str(8, 4) === "WEBP") return "image/webp";
  if (str(4, 4) === "ftyp") {
    const brand = str(8, 4);
    if (["heic", "heix", "mif1", "heim", "heis"].includes(brand)) return "image/heic";
    if (brand === "qt  ") return "video/quicktime";
    return "video/mp4";
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video/webm";
  return null;
}

export function kindForMime(mime: string): "image" | "video" | null {
  if ((UPLOAD_LIMITS.imageTypes as readonly string[]).includes(mime)) return "image";
  if ((UPLOAD_LIMITS.videoTypes as readonly string[]).includes(mime)) return "video";
  return null;
}

export function maxBytesFor(mime: string, demo: boolean): number {
  const kind = kindForMime(mime);
  const base = kind === "video" ? UPLOAD_LIMITS.videoMaxBytes : UPLOAD_LIMITS.imageMaxBytes;
  return demo ? Math.min(base, UPLOAD_LIMITS.demoMaxBytes) : base;
}

/** Sniffed type must be in the same family as the declared one (mp4/quicktime share containers). */
export function mimeCompatible(declared: string, sniffed: string | null): boolean {
  if (!sniffed) return false;
  if (declared === sniffed) return true;
  const videoFamily = ["video/mp4", "video/quicktime"];
  return videoFamily.includes(declared) && videoFamily.includes(sniffed);
}
