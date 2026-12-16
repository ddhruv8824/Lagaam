import { demoDb, demoStorage, demoPutFile, resetDemoDb } from "@/lib/data/demo-db";
import type { Session } from "@/lib/auth/session";
import { istDateKey } from "@/lib/time";

export const db = demoDb;
export const storage = demoStorage;
export { resetDemoDb, demoPutFile };

export const admin: Session = { sub: "demo-admin", role: "admin", label: "Admin", exp: Date.now() / 1000 + 3600 };
export const moderator: Session = { sub: "demo-moderator", role: "moderator", label: "Mod", exp: Date.now() / 1000 + 3600 };

export function validReport(overrides: Record<string, unknown> = {}) {
  const t = new Date(Date.now() - 2 * 3600_000);
  return {
    registration: "rj 14 pa 1234",
    operator: "Test Travels",
    bus_type: "sleeper",
    district: "JAI",
    location: "Tonk Road near Sanganer",
    violations: ["overspeeding", "dangerous_overtaking"],
    incident_date: istDateKey(t),
    incident_time: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).format(t),
    description: "Bus overtook on a blind curve at high speed and forced oncoming traffic off the road.",
    first_hand: true,
    reporter_name: "Asha Test",
    reporter_contact: "asha@example.org",
    consent: true,
    hide_identity: true,
    upload_ids: [],
    website: "",
    ...overrides,
  };
}

export const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, ...new Array(54).fill(0)]);
export const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(56).fill(0)]);
