"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { correctionSchema } from "@/lib/validation";
import { useI18n } from "@/lib/i18n/client";
import { withBase } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/card";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/form-controls";

type In = z.input<typeof correctionSchema>;
type Out = z.output<typeof correctionSchema>;

export function CorrectionForm({ registration = "", defaultKind = "correction" }: { registration?: string; defaultKind?: In["kind"] }) {
  const { t } = useI18n();
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<In, unknown, Out>({
    resolver: zodResolver(correctionSchema),
    defaultValues: { kind: defaultKind, registration, report_tracking_id: "", requester_name: "", requester_contact: "", message: "", website: "" },
  });

  if (state === "done") return <Notice tone="neutral" className="border-go"><p role="status">{t.correction.done}</p></Notice>;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        setErr(null);
        setState("sending");
        const res = await fetch(withBase("/api/corrections"), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
        if (res.ok) setState("done");
        else {
          setState("idle");
          setErr(res.status === 429 ? t.errors.rate_limited : t.errors.generic);
        }
      })}
    >
      <div aria-hidden className="absolute -left-[9999px]"><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="c-kind">{t.correction.kind}</Label>
          <Select id="c-kind" {...register("kind")}>
            {(Object.keys(t.correction.kinds) as (keyof typeof t.correction.kinds)[]).map((k) => <option key={k} value={k}>{t.correction.kinds[k]}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="c-reg">{t.report.registration}</Label>
          <Input id="c-reg" className="font-mono uppercase" {...register("registration")} />
        </div>
        <div>
          <Label htmlFor="c-name">{t.correction.name}</Label>
          <Input id="c-name" aria-invalid={!!errors.requester_name} {...register("requester_name")} />
          <FieldError>{errors.requester_name && t.errors.required}</FieldError>
        </div>
        <div>
          <Label htmlFor="c-contact">{t.correction.contact}</Label>
          <Input id="c-contact" aria-invalid={!!errors.requester_contact} {...register("requester_contact")} />
          <FieldError>{errors.requester_contact && t.errors.invalid_contact}</FieldError>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="c-track">{t.correction.tracking}</Label>
          <Input id="c-track" className="font-mono uppercase" {...register("report_tracking_id")} />
        </div>
      </div>
      <div>
        <Label htmlFor="c-msg">{t.correction.message}</Label>
        <Textarea id="c-msg" aria-invalid={!!errors.message} {...register("message")} />
        <FieldError>{errors.message && t.errors.too_short}</FieldError>
      </div>
      {err && <Notice tone="red"><p role="alert">{err}</p></Notice>}
      <Button type="submit" variant="dark" size="lg" disabled={state === "sending"}>{t.correction.submit}</Button>
    </form>
  );
}
