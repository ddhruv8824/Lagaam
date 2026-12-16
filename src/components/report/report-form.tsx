"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch, type FieldError as RHFError, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Copy, FileVideo, ImagePlus, Loader2, Smartphone, X } from "lucide-react";
import { reportSubmissionSchema, type ReportFormValues, type ReportSubmission } from "@/lib/validation";
import { useI18n } from "@/lib/i18n/client";
import { DISTRICTS } from "@/lib/config/districts";
import { VIOLATIONS } from "@/lib/config/violations";
import { BUS_TYPES, busTypeName } from "@/lib/config/bus-types";
import { UPLOAD_LIMITS } from "@/lib/config/site";
import { formatRegistration, normalizeRegistration } from "@/lib/registration";
import { istDateKey } from "@/lib/time";
import { COMPLAINT_FILED, INVOLVEMENT } from "@/lib/config/labels";
import { withBase, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, Notice } from "@/components/ui/card";
import { CheckRow, FieldError, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/form-controls";

const STEP_FIELDS: Path<ReportFormValues>[][] = [
  ["registration", "operator", "bus_type", "district", "location"],
  ["violations", "incident_date", "incident_time", "description", "first_hand"],
  [],
  ["reporter_name", "reporter_contact", "consent", "hide_identity"],
];

interface PickedFile { file: File; url: string; error?: string }

export function ReportForm({ initialRegistration = "", demoMode }: { initialRegistration?: string; demoMode: boolean }) {
  const { t, locale } = useI18n();
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [phase, setPhase] = useState<"idle" | "uploading" | "submitting">("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const now = new Date();
  const form = useForm<ReportFormValues, unknown, ReportSubmission>({
    resolver: zodResolver(reportSubmissionSchema),
    mode: "onTouched",
    defaultValues: {
      registration: initialRegistration ? formatRegistration(initialRegistration) : "",
      operator: "",
      bus_type: "private",
      district: "" as never,
      location: "",
      violations: [],
      incident_date: istDateKey(now),
      incident_time: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).format(now),
      description: "",
      first_hand: false,
      involvement: "witness",
      complaint_filed: "unknown",
      reporter_name: "",
      reporter_contact: "",
      consent: false,
      hide_identity: true,
      upload_ids: [],
      website: "",
    },
  });
  const { register, handleSubmit, trigger, formState: { errors }, control, setValue } = form;

  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);
  useEffect(() => () => filesRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);
  useEffect(() => headingRef.current?.focus(), [step, done]);

  const msg = (e?: RHFError | { message?: string; type?: string }) => {
    if (!e) return undefined;
    const key = e.message as keyof typeof t.errors;
    if (key && key in t.errors) return t.errors[key];
    if (e.type === "too_small") return t.errors.too_short;
    return t.errors.required;
  };

  const maxFor = (type: string) => {
    const base = type.startsWith("video/") ? UPLOAD_LIMITS.videoMaxBytes : UPLOAD_LIMITS.imageMaxBytes;
    return demoMode ? Math.min(base, UPLOAD_LIMITS.demoMaxBytes) : base;
  };
  const accepted = [...UPLOAD_LIMITS.imageTypes, ...UPLOAD_LIMITS.videoTypes];

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files];
    for (const file of Array.from(list)) {
      if (next.length >= UPLOAD_LIMITS.maxFiles) break;
      let error: string | undefined;
      if (!(accepted as string[]).includes(file.type)) error = "Unsupported file type";
      else if (file.size > maxFor(file.type)) error = `Too large (max ${Math.round(maxFor(file.type) / 1048576)} MB)`;
      next.push({ file, url: URL.createObjectURL(file), error });
    }
    setFiles(next);
  };

  const removeFile = (i: number) => {
    URL.revokeObjectURL(files[i].url);
    setFiles(files.filter((_, idx) => idx !== i));
  };

  const goNext = async () => {
    if (step === 2 && files.some((f) => f.error)) return;
    const ok = await trigger(STEP_FIELDS[step]);
    if (ok) setStep((s) => Math.min(s + 1, 3));
  };

  const onSubmit = async (values: ReportSubmission) => {
    setServerError(null);
    try {
      let upload_ids: string[] = [];
      const valid = files.filter((f) => !f.error);
      if (valid.length) {
        setPhase("uploading");
        const res = await fetch(withBase("/api/uploads"), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ files: valid.map((f) => ({ name: f.file.name, type: f.file.type, size: f.file.size })) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? data.error);
        await Promise.all(
          data.slots.map(async (slot: { id: string; url: string; headers: Record<string, string> }, i: number) => {
            const up = await fetch(slot.url, { method: "PUT", headers: slot.headers, body: valid[i].file });
            if (!up.ok) throw new Error(`Upload failed for ${valid[i].file.name}`);
          }),
        );
        upload_ids = data.slots.map((s: { id: string }) => s.id);
      }
      setPhase("submitting");
      const res = await fetch(withBase("/api/reports"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...values, upload_ids }),
      });
      const data = await res.json();
      if (res.status === 429) throw new Error(t.errors.rate_limited);
      if (!res.ok) throw new Error(data.message ?? t.errors.generic);
      setDone(data.tracking_id);
    } catch (e) {
      setServerError(e instanceof Error ? e.message : t.errors.generic);
    } finally {
      setPhase("idle");
    }
  };

  const selected = useWatch({ control, name: "violations" }) ?? [];
  const regValue = useWatch({ control, name: "registration" });
  const normalized = useMemo(() => normalizeRegistration(regValue ?? ""), [regValue]);

  if (done) {
    return (
      <Card className="mx-auto max-w-xl border-ink p-6 text-center sm:p-10">
        <CheckCircle2 className="mx-auto size-14 text-go" aria-hidden />
        <h2 ref={headingRef} tabIndex={-1} className="mt-4 text-3xl font-bold">{t.report.successTitle}</h2>
        <p className="mt-2 text-muted">{t.report.successSub}</p>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted">{t.report.trackingId}</p>
        <div className="mt-2 flex items-center justify-center gap-2">
          <code className="rounded-lg border-2 border-ink bg-signal px-4 py-2 font-mono text-2xl font-semibold tracking-wider">{done}</code>
          <Button
            variant="outline"
            size="icon"
            aria-label={t.common.copy}
            onClick={() => navigator.clipboard.writeText(done).then(() => setCopied(true))}
          >
            {copied ? <CheckCircle2 /> : <Copy />}
          </Button>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild variant="dark" size="lg">
            <Link href={`/report/status?id=${done}`}>{t.report.trackCta}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <a href={withBase("/report")}>{t.report.another}</a>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mx-auto max-w-2xl">
      {/* Progress */}
      <ol className="mb-6 grid grid-cols-4 gap-2" aria-label="Progress">
        {t.report.steps.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <div className={cn("h-2 rounded-full", i <= step ? "bg-ink" : "bg-line")} />
            <p className={cn("mt-2 text-xs font-semibold sm:text-sm", i === step ? "text-ink" : "text-muted")}>
              <span className="font-mono">{i + 1}.</span> {label}
            </p>
          </li>
        ))}
      </ol>

      <Card className="p-5 sm:p-8">
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">{t.report.steps[step]}</h2>

        {/* Honeypot */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label>
        </div>

        {step === 0 && (
          <div className="mt-6 space-y-5">
            <div>
              <Label htmlFor="registration">{t.report.registration}</Label>
              <Input
                id="registration"
                className="font-mono text-xl font-semibold uppercase tracking-widest"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={!!errors.registration}
                aria-describedby="registration-hint registration-err"
                {...register("registration", { onChange: (e) => setValue("registration", e.target.value.toUpperCase()) })}
              />
              <FieldHint id="registration-hint">
                {t.report.registrationHint}
                {normalized.length >= 6 && <> · <span className="font-mono font-semibold text-ink">{formatRegistration(normalized)}</span></>}
              </FieldHint>
              <FieldError id="registration-err">{msg(errors.registration)}</FieldError>
            </div>
            <div>
              <Label htmlFor="operator">{t.report.operator}</Label>
              <Input id="operator" {...register("operator")} />
            </div>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">{t.report.busType}</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {BUS_TYPES.map((bt) => (
                  <label key={bt} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-2 border-line bg-card px-3 has-[:checked]:border-ink has-[:checked]:bg-signal/25">
                    <input type="radio" value={bt} className="size-5 accent-ink" {...register("bus_type")} />
                    <span className="text-sm font-medium">{busTypeName(bt, locale)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <Label htmlFor="district">{t.report.district}</Label>
              <Select id="district" aria-invalid={!!errors.district} {...register("district")}>
                <option value="">{t.report.selectDistrict}</option>
                {DISTRICTS.map((d) => (
                  <option key={d.code} value={d.code}>{locale === "hi" ? `${d.hi} (${d.en})` : d.en}</option>
                ))}
              </Select>
              <FieldError>{errors.district && t.errors.required}</FieldError>
            </div>
            <div>
              <Label htmlFor="location">{t.report.location}</Label>
              <Input id="location" aria-invalid={!!errors.location} placeholder={t.report.locationHint} {...register("location")} />
              <FieldError>{msg(errors.location)}</FieldError>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="mt-6 space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t.report.violations}</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {VIOLATIONS.map((v) => (
                  <CheckRow key={v.code} value={v.code} {...register("violations")}>
                    {v[locale]}
                  </CheckRow>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted" aria-live="polite">{selected.length} selected</p>
              <FieldError>{msg(errors.violations as RHFError | undefined)}</FieldError>
            </fieldset>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="incident_date">{t.report.date}</Label>
                <Input id="incident_date" type="date" max={istDateKey(new Date())} aria-invalid={!!errors.incident_date} {...register("incident_date")} />
              </div>
              <div>
                <Label htmlFor="incident_time">{t.report.time}</Label>
                <Input id="incident_time" type="time" aria-invalid={!!errors.incident_time} {...register("incident_time")} />
              </div>
            </div>
            <FieldError>{msg(errors.incident_date) ?? msg(errors.incident_time)}</FieldError>
            <div>
              <Label htmlFor="description">{t.report.description}</Label>
              <Textarea id="description" maxLength={2000} aria-invalid={!!errors.description} aria-describedby="desc-hint" {...register("description")} />
              <FieldHint id="desc-hint">{t.report.descriptionHint}</FieldHint>
              <FieldError>{msg(errors.description)}</FieldError>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t.report.involvement}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(["witness", "affected"] as const).map((v) => (
                  <label key={v} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-2 border-line bg-card p-3 text-sm has-[:checked]:border-ink has-[:checked]:bg-signal/20">
                    <input type="radio" value={v} className="size-5 accent-ink" {...register("involvement")} />
                    {INVOLVEMENT[v][locale]}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <Label htmlFor="complaint_filed">{t.report.complaintFiled}</Label>
              <Select id="complaint_filed" {...register("complaint_filed")}>
                {(["unknown", "none", "police", "rto", "settled"] as const).map((v) => (
                  <option key={v} value={v}>{COMPLAINT_FILED[v][locale]}</option>
                ))}
              </Select>
            </div>
            <div>
              <CheckRow {...register("first_hand")}>{t.report.firstHand}</CheckRow>
              <FieldError>{msg(errors.first_hand)}</FieldError>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-6 space-y-4">
            <Notice>
              <p className="flex items-start gap-2 font-semibold"><Smartphone className="mt-0.5 size-4 shrink-0" aria-hidden />{t.home.safety}</p>
            </Notice>
            <p className="text-sm text-muted">{t.report.evidenceHint}{demoMode && " Demo mode: max 4 MB per file."}</p>
            <label className={cn("flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ink bg-paper p-6 text-center hover:bg-signal/15", files.length >= UPLOAD_LIMITS.maxFiles && "pointer-events-none opacity-50")}>
              <ImagePlus className="size-8" aria-hidden />
              <span className="font-semibold">{t.report.addFiles}</span>
              <span className="text-xs text-muted">JPG, PNG, WEBP, HEIC, MP4, MOV, WEBM · {files.length}/{UPLOAD_LIMITS.maxFiles}</span>
              <input type="file" multiple accept={accepted.join(",")} className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </label>
            {files.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {files.map((f, i) => (
                  <li key={f.url} className={cn("relative overflow-hidden rounded-lg border-2", f.error ? "border-danger" : "border-line")}>
                    {f.file.type.startsWith("image/") && f.file.type !== "image/heic" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={f.url} alt={`Preview of ${f.file.name}`} className="aspect-square w-full object-cover" />
                    ) : f.file.type.startsWith("video/") ? (
                      <video src={f.url} className="aspect-square w-full bg-ink object-cover" muted playsInline controls aria-label={`Preview of ${f.file.name}`} />
                    ) : (
                      <div className="flex aspect-square items-center justify-center bg-neutral-100"><FileVideo className="size-8" /></div>
                    )}
                    <div className="p-2 text-xs">
                      <p className="truncate font-medium">{f.file.name}</p>
                      <p className={f.error ? "font-semibold text-danger" : "text-muted"}>{f.error ?? `${(f.file.size / 1048576).toFixed(1)} MB`}</p>
                    </div>
                    <button type="button" onClick={() => removeFile(i)} aria-label={`${t.report.remove} ${f.file.name}`} className="absolute right-1.5 top-1.5 flex size-9 items-center justify-center rounded-full bg-ink text-white">
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="mt-6 space-y-5">
            <div>
              <Label htmlFor="reporter_name">{t.report.name}</Label>
              <Input id="reporter_name" autoComplete="name" aria-invalid={!!errors.reporter_name} {...register("reporter_name")} />
              <FieldError>{msg(errors.reporter_name)}</FieldError>
            </div>
            <div>
              <Label htmlFor="reporter_contact">{t.report.contact}</Label>
              <Input id="reporter_contact" autoComplete="email" inputMode="email" aria-invalid={!!errors.reporter_contact} aria-describedby="contact-hint" {...register("reporter_contact")} />
              <FieldHint id="contact-hint">{t.report.contactHint}</FieldHint>
              <FieldError>{msg(errors.reporter_contact)}</FieldError>
            </div>
            <CheckRow {...register("hide_identity")}>{t.report.hideIdentity}</CheckRow>
            <div>
              <CheckRow {...register("consent")}>
                {t.report.consent} <Link href="/privacy" className="underline" target="_blank">{t.nav.privacy}</Link>
              </CheckRow>
              <FieldError>{msg(errors.consent)}</FieldError>
            </div>
            {serverError && <Notice tone="red"><p role="alert">{serverError}</p></Notice>}
          </div>
        )}

        <div className="mt-8 flex gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" onClick={() => setStep((s) => s - 1)} disabled={phase !== "idle"}>
              {t.common.back}
            </Button>
          )}
          {step < 3 ? (
            <Button type="button" size="lg" className="flex-1" onClick={goNext}>
              {t.common.next}
            </Button>
          ) : (
            <Button type="submit" size="lg" variant="dark" className="flex-1" disabled={phase !== "idle"}>
              {phase !== "idle" && <Loader2 className="animate-spin" />}
              {phase === "uploading" ? t.report.uploading : phase === "submitting" ? t.report.submitting : t.report.submit}
            </Button>
          )}
        </div>
      </Card>
      <p className="mt-4 text-center text-xs text-muted">{t.common.allegation}</p>
    </form>
  );
}
