/**
 * Indian vehicle registration helpers.
 * Standard: SS NN XXX NNNN  (e.g. RJ 14 PA 1234)
 * Bharat series: YY BH NNNN XX (e.g. 22 BH 1234 AA)
 */
const STANDARD = /^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{1,4})$/;
const BHARAT = /^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/;

/** Uppercase and strip spaces, dashes, dots and other separators. */
export function normalizeRegistration(input: string): string {
  return (input ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidRegistration(input: string): boolean {
  const n = normalizeRegistration(input);
  if (BHARAT.test(n)) return true;
  const m = STANDARD.exec(n);
  return !!m && m[4].length === 4;
}

/** Human-friendly spacing: RJ14PA1234 -> "RJ 14 PA 1234". */
export function formatRegistration(input: string): string {
  const n = normalizeRegistration(input);
  const b = BHARAT.exec(n);
  if (b) return `${b[1]} ${b[2]} ${b[3]} ${b[4]}`;
  const m = STANDARD.exec(n);
  if (!m) return n;
  return [m[1], m[2].padStart(2, "0"), m[3], m[4]].filter(Boolean).join(" ");
}

/** Demo identifiers use the non-existent RTO code "00" so they can never collide with a real bus. */
export function isDemoRegistration(input: string): boolean {
  return /^[A-Z]{2}00/.test(normalizeRegistration(input));
}
