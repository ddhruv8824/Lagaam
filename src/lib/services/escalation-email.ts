/**
 * Email escalation interface (prepared, NOT active in the MVP).
 *
 * Sending requires: an approved complaint, a recipient verified by an admin,
 * a documented basis for sharing evidence, and an explicit human click. The
 * default transport refuses to send. Implement `EmailTransport` with Resend,
 * SES, or the state e-mail gateway once recipients are verified.
 */
import type { AuthorityComplaint } from "../types";

export interface EmailTransport {
  send(msg: { to: string; subject: string; text: string; attachments?: { name: string; url: string }[] }): Promise<{ id: string }>;
}

export const disabledTransport: EmailTransport = {
  async send() {
    throw new Error("Email escalation is disabled in the MVP. Download or copy the complaint and send it manually.");
  },
};

export function canSend(c: AuthorityComplaint): { ok: boolean; reason?: string } {
  if (c.status !== "approved") return { ok: false, reason: "Complaint must be approved by an admin." };
  if (!c.recipient_verified || !c.recipient_email) return { ok: false, reason: "Recipient must be verified." };
  if (!c.sharing_basis) return { ok: false, reason: "A basis for sharing evidence must be recorded." };
  return { ok: true };
}
