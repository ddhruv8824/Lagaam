"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getBackend } from "@/lib/data";
import { authenticate, endSession, getSession, startSession } from "@/lib/auth/server";
import { loginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/security/request";
import { ServiceError, audit } from "@/lib/services/common";
import {
  approveComplaint, deleteAccident, draftComplaint, moderateGoodDeed, moderateReport, resolveCorrection, setEvidencePublication, updateBus, upsertAccident,
} from "@/lib/services/admin";

const s = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

function fail(path: string, e: unknown): never {
  const code = e instanceof ServiceError ? e.message : "Unexpected error";
  if (!(e instanceof ServiceError)) console.error(e);
  redirect(`${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(code)}`);
}

export async function loginAction(_: unknown, fd: FormData): Promise<{ error?: string }> {
  const ip = clientIp(await headers());
  if (!rateLimit("login", ip).ok) return { error: "Too many attempts. Try again in 15 minutes." };
  const parsed = loginSchema.safeParse({ email: s(fd, "email"), password: s(fd, "password") });
  if (!parsed.success) return { error: "Enter a valid email and password." };
  const session = await authenticate(parsed.data.email, parsed.data.password);
  if (!session) return { error: "Invalid credentials or not a moderator." };
  await startSession(session);
  const { db } = await getBackend();
  await audit(db, { ...session, exp: 0 }, "login", "user", session.sub);
  redirect("/admin");
}

export async function logoutAction() {
  await endSession();
  redirect("/admin/login");
}

export async function moderateAction(fd: FormData) {
  const back = `/admin/reports/${s(fd, "report_id")}`;
  try {
    const { db } = await getBackend();
    await moderateReport(db, await getSession(), {
      report_id: s(fd, "report_id"),
      action: s(fd, "action"),
      note: s(fd, "note"),
      public_summary: s(fd, "public_summary"),
      duplicate_of: s(fd, "duplicate_of") || undefined,
    });
  } catch (e) {
    fail(back, e);
  }
  revalidatePath("/", "layout");
  redirect(`${back}?ok=1`);
}

export async function evidenceAction(fd: FormData) {
  const back = `/admin/reports/${s(fd, "report_id")}`;
  try {
    const { db, storage } = await getBackend();
    await setEvidencePublication(db, storage, await getSession(), {
      evidence_id: s(fd, "evidence_id"),
      publish: s(fd, "publish") === "1",
      redaction_confirmed: s(fd, "redaction_confirmed") === "on",
    });
  } catch (e) {
    fail(back, e);
  }
  redirect(`${back}?ok=1`);
}

export async function updateBusAction(fd: FormData) {
  try {
    const { db } = await getBackend();
    await updateBus(db, await getSession(), s(fd, "id"), {
      operator: s(fd, "operator") || null,
      official_ack_status: s(fd, "official_ack_status") as never,
      official_ack_note: s(fd, "official_ack_note") || null,
    });
  } catch (e) {
    fail("/admin/buses", e);
  }
  revalidatePath("/", "layout");
  redirect("/admin/buses?ok=1");
}

export async function accidentAction(fd: FormData) {
  let grouped = false;
  try {
    const { db } = await getBackend();
    const num = (k: string) => (s(fd, k) === "" ? null : Number(s(fd, k)));
    const r = await upsertAccident(db, await getSession(), {
      id: s(fd, "id") || undefined,
      title: s(fd, "title"),
      incident_type: s(fd, "incident_type"),
      district: s(fd, "district"),
      location: s(fd, "location"),
      occurred_at: s(fd, "occurred_at"),
      description: s(fd, "description"),
      verification: s(fd, "verification"),
      source_url: s(fd, "source_url"),
      source_publisher: s(fd, "source_publisher"),
      source_title: s(fd, "source_title"),
      source_is_official: s(fd, "source_is_official") === "on",
      deaths: num("deaths"),
      injuries: num("injuries"),
      casualties_from_source: s(fd, "casualties_from_source") === "on",
    });
    grouped = r.grouped;
  } catch (e) {
    fail("/admin/accidents", e);
  }
  revalidatePath("/", "layout");
  redirect(`/admin/accidents?ok=${grouped ? "grouped" : "1"}`);
}

export async function deleteAccidentAction(fd: FormData) {
  try {
    const { db } = await getBackend();
    await deleteAccident(db, await getSession(), s(fd, "id"));
  } catch (e) {
    fail("/admin/accidents", e);
  }
  revalidatePath("/", "layout");
  redirect("/admin/accidents?ok=1");
}

export async function correctionAction(fd: FormData) {
  try {
    const { db } = await getBackend();
    await resolveCorrection(db, await getSession(), s(fd, "id"), s(fd, "status") === "rejected" ? "rejected" : "resolved", s(fd, "note"));
  } catch (e) {
    fail("/admin/corrections", e);
  }
  redirect("/admin/corrections?ok=1");
}

export async function draftComplaintAction(fd: FormData) {
  let id = "";
  try {
    const { db } = await getBackend();
    id = (await draftComplaint(db, await getSession(), s(fd, "bus_id"))).id;
  } catch (e) {
    fail("/admin/complaints", e);
  }
  redirect(`/admin/complaints?open=${id}`);
}

export async function approveComplaintAction(fd: FormData) {
  try {
    const { db } = await getBackend();
    await approveComplaint(db, await getSession(), {
      id: s(fd, "id"),
      recipient_email: s(fd, "recipient_email"),
      recipient_verified: s(fd, "recipient_verified") === "on",
      sharing_basis: s(fd, "sharing_basis"),
    });
  } catch (e) {
    fail(`/admin/complaints?open=${s(fd, "id")}`, e);
  }
  redirect(`/admin/complaints?open=${s(fd, "id")}&ok=1`);
}

export async function goodDeedAction(fd: FormData) {
  try {
    const { db } = await getBackend();
    await moderateGoodDeed(db, await getSession(), s(fd, "id"), s(fd, "status") === "approved" ? "approved" : "rejected", s(fd, "note"));
  } catch (e) {
    fail("/admin/good-deeds", e);
  }
  revalidatePath("/");
  redirect("/admin/good-deeds?ok=1");
}
