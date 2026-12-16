import { z } from "zod";
import { BUS_TYPES } from "./config/bus-types";
import { DISTRICT_CODES } from "./config/districts";
import { VIOLATION_CODES } from "./config/violations";
import { UPLOAD_LIMITS } from "./config/site";
import { GOOD_DEEDS } from "./types";
import { isValidRegistration, normalizeRegistration } from "./registration";

/** Strip control chars and collapse whitespace; React escapes output, this keeps stored text clean. */
export function cleanText(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>/g, "")
    .trim();
}

const text = (min: number, max: number) => z.string().transform(cleanText).pipe(z.string().min(min).max(max));
const optionalText = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? cleanText(v) : ""))
    .pipe(z.string().max(max));

export const registrationSchema = z
  .string()
  .transform(normalizeRegistration)
  .refine(isValidRegistration, { message: "invalid_registration" });

const contactSchema = z
  .string()
  .transform((v) => v.trim())
  .refine(
    (v) => z.email().safeParse(v).success || /^(\+91[\s-]?)?[6-9]\d{9}$/.test(v.replace(/\s/g, "")),
    { message: "invalid_contact" },
  );

export const vehicleStepSchema = z.object({
  registration: registrationSchema,
  operator: optionalText(120),
  bus_type: z.enum(BUS_TYPES),
  district: z.enum(DISTRICT_CODES),
  location: text(3, 200),
});

export const violationStepSchema = z.object({
  violations: z.array(z.enum(VIOLATION_CODES)).min(1, "select_violation").max(VIOLATION_CODES.length),
  incident_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "invalid_date"),
  incident_time: z.string().regex(/^\d{2}:\d{2}$/, "invalid_time"),
  description: text(20, 2000),
  first_hand: z.boolean().refine((v) => v === true, { message: "first_hand_required" }),
  involvement: z.enum(["witness", "affected"]).default("witness"),
  complaint_filed: z.enum(["police", "rto", "settled", "none", "unknown"]).default("unknown"),
});

export const reporterStepSchema = z.object({
  reporter_name: text(2, 80),
  reporter_contact: contactSchema,
  consent: z.boolean().refine((v) => v === true, { message: "consent_required" }),
  hide_identity: z.boolean(),
});

export const reportSubmissionSchema = vehicleStepSchema
  .extend(violationStepSchema.shape)
  .extend(reporterStepSchema.shape)
  .extend({
    upload_ids: z.array(z.string().uuid()).max(UPLOAD_LIMITS.maxFiles).default([]),
    /** Honeypot: real users never fill this. */
    website: z.string().max(0).optional().or(z.literal("")),
  })
  .superRefine((v, ctx) => {
    const when = new Date(`${v.incident_date}T${v.incident_time}:00+05:30`).getTime();
    if (Number.isNaN(when) || when > Date.now() + 5 * 60_000) {
      ctx.addIssue({ code: "custom", path: ["incident_date"], message: "future_date" });
    }
    if (when < Date.now() - 365 * 24 * 3600_000) {
      ctx.addIssue({ code: "custom", path: ["incident_date"], message: "too_old" });
    }
  });

export type ReportSubmission = z.infer<typeof reportSubmissionSchema>;
export type ReportFormValues = z.input<typeof reportSubmissionSchema>;

export const uploadRequestSchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().min(1).max(200),
        type: z.string().min(3).max(100),
        size: z.number().int().positive(),
      }),
    )
    .min(1)
    .max(UPLOAD_LIMITS.maxFiles),
});

export const correctionSchema = z.object({
  kind: z.enum(["correction", "operator_response", "removal", "privacy"]),
  registration: z.string().optional().transform((v) => (v ? normalizeRegistration(v) : "")),
  report_tracking_id: optionalText(20),
  requester_name: text(2, 80),
  requester_contact: contactSchema,
  message: text(20, 2000),
  website: z.string().max(0).optional().or(z.literal("")),
});

export const trackSchema = z.object({
  tracking_id: z.string().transform((v) => v.trim().toUpperCase()).pipe(z.string().regex(/^LGM-[A-Z0-9]{4}-[A-Z0-9]{4}$/)),
});

export const moderationSchema = z.object({
  report_id: z.string().min(1),
  action: z.enum(["approve", "reject", "request_evidence", "merge_duplicate"]),
  note: optionalText(1000),
  public_summary: optionalText(500),
  duplicate_of: z.string().optional(),
});

export const accidentInputSchema = z.object({
  id: z.string().optional(),
  title: text(5, 200),
  incident_type: z.enum(["accident", "unsafe_driving", "other"]),
  district: z.enum(DISTRICT_CODES),
  location: text(3, 200),
  occurred_at: z.string().min(10),
  description: text(10, 2000),
  verification: z.enum(["unverified", "source_verified", "officially_confirmed", "disputed"]),
  source_url: z.url().refine((u) => /^https?:\/\//.test(u), "invalid_url"),
  source_publisher: text(2, 120),
  source_title: text(3, 300),
  source_is_official: z.boolean().default(false),
  deaths: z.number().int().min(0).nullable().default(null),
  injuries: z.number().int().min(0).nullable().default(null),
  casualties_from_source: z.boolean().default(false),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(6).max(200),
});

export const goodDeedSchema = z.object({
  registration: registrationSchema,
  operator: optionalText(120),
  district: z.enum(DISTRICT_CODES),
  location: text(3, 200),
  deeds: z.array(z.enum(GOOD_DEEDS)).min(1, "select_deed"),
  note: text(10, 600),
  reporter_name: text(2, 80),
  reporter_contact: contactSchema,
  consent: z.boolean().refine((v) => v === true, { message: "consent_required" }),
  website: z.string().max(0).optional().or(z.literal("")),
});
