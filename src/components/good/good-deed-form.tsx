"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { goodDeedSchema } from "@/lib/validation";
import { GOOD_DEEDS } from "@/lib/types";
import { GOOD_DEED_LABELS } from "@/lib/config/labels";
import { DISTRICTS } from "@/lib/config/districts";
import { useI18n } from "@/lib/i18n/client";
import { withBase } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/card";
import { CheckRow, FieldError, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/form-controls";

type In = z.input<typeof goodDeedSchema>;
type Out = z.output<typeof goodDeedSchema>;

export function GoodDeedForm() {
  const { t, locale } = useI18n();
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<In, unknown, Out>({
    resolver: zodResolver(goodDeedSchema),
    defaultValues: { registration: "", operator: "", district: undefined, location: "", deeds: [], note: "", reporter_name: "", reporter_contact: "", consent: false, website: "" },
  });

  if (state === "done")
    return (
      <Notice tone="neutral" className="border-go bg-green-50">
        <p role="status" className="text-base font-semibold text-go">{t.good.done}</p>
      </Notice>
    );

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={handleSubmit(async (values) => {
        setErr(null);
        setState("sending");
        const res = await fetch(withBase("/api/good-deeds"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
        if (res.ok) return setState("done");
        setState("idle");
        setErr(res.status === 429 ? t.errors.rate_limited : res.status === 409 ? t.good.duplicate : t.errors.generic);
      })}
    >
      <div aria-hidden className="absolute -left-[9999px]"><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="g-reg">{t.report.registration}</Label>
          <Input id="g-reg" className="font-mono uppercase" placeholder="RJ 14 PA 1234" aria-invalid={!!errors.registration} {...register("registration")} />
          <FieldError>{errors.registration && t.errors.invalid_registration}</FieldError>
        </div>
        <div>
          <Label htmlFor="g-op">{t.report.operator}</Label>
          <Input id="g-op" {...register("operator")} />
        </div>
        <div>
          <Label htmlFor="g-dist">{t.report.district}</Label>
          <Select id="g-dist" aria-invalid={!!errors.district} defaultValue="" {...register("district")}>
            <option value="" disabled>{t.report.selectDistrict}</option>
            {DISTRICTS.map((d) => <option key={d.code} value={d.code}>{locale === "hi" ? d.hi : d.en}</option>)}
          </Select>
          <FieldError>{errors.district && t.errors.required}</FieldError>
        </div>
        <div>
          <Label htmlFor="g-loc">{t.good.location}</Label>
          <Input id="g-loc" aria-invalid={!!errors.location} {...register("location")} />
          <FieldError>{errors.location && t.errors.required}</FieldError>
        </div>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t.good.deeds}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GOOD_DEEDS.map((d) => (
            <CheckRow key={d} value={d} {...register("deeds")}>{GOOD_DEED_LABELS[d][locale]}</CheckRow>
          ))}
        </div>
        <FieldError>{errors.deeds && t.errors.select_violation}</FieldError>
      </fieldset>

      <div>
        <Label htmlFor="g-note">{t.good.note}</Label>
        <Textarea id="g-note" aria-invalid={!!errors.note} {...register("note")} />
        <FieldHint>{t.good.noteHint}</FieldHint>
        <FieldError>{errors.note && t.errors.too_short}</FieldError>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="g-name">{t.good.name}</Label>
          <Input id="g-name" autoComplete="given-name" aria-invalid={!!errors.reporter_name} {...register("reporter_name")} />
          <FieldError>{errors.reporter_name && t.errors.required}</FieldError>
        </div>
        <div>
          <Label htmlFor="g-contact">{t.good.contact}</Label>
          <Input id="g-contact" autoComplete="email" aria-invalid={!!errors.reporter_contact} {...register("reporter_contact")} />
          <FieldError>{errors.reporter_contact && t.errors.invalid_contact}</FieldError>
        </div>
      </div>

      <div>
        <CheckRow {...register("consent")}>{t.good.consent}</CheckRow>
        <FieldError>{errors.consent && t.errors.consent_required}</FieldError>
      </div>

      {err && <Notice tone="red"><p role="alert">{err}</p></Notice>}
      <Button type="submit" variant="success" size="lg" className="w-full sm:w-auto" disabled={state === "sending"}>{t.good.submit}</Button>
    </form>
  );
}
