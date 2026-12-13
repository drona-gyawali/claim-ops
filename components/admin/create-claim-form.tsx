"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useCreateClaim } from "@/hooks/use-claim-actions";
import { INSURER_LABELS, INSURER_OPTIONS } from "@/lib/constants";
import {
  formatCurrency,
  formatDate,
  shortId,
  todayISODate,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  ClaimDetail,
  CreateClaimPayload,
  Insurer,
} from "@/lib/types";

interface FormState {
  patientName: string;
  memberId: string;
  serviceDate: string;
  serviceType: string;
  cptCode: string;
  cptModifier: string;
  icdCode: string;
  diagnosisLabel: string;
  placeOfService: "02" | "11";
  providerName: string;
  insurer: Insurer;
  amountBilled: string;
}

const EMPTY_FORM: FormState = {
  patientName: "",
  memberId: "",
  serviceDate: todayISODate(),
  serviceType: "",
  cptCode: "",
  cptModifier: "",
  icdCode: "",
  diagnosisLabel: "",
  placeOfService: "02",
  providerName: "",
  insurer: "TX_MEDICAID_TMHP",
  amountBilled: "",
};

function extractFieldErrors(error: unknown): Record<string, string> {
  const details = (error as { details?: unknown } | null)?.details;
  if (!details || typeof details !== "object") return {};
  const fieldErrors = (details as { fieldErrors?: Record<string, string[]> })
    .fieldErrors;
  if (!fieldErrors) return {};
  return Object.fromEntries(
    Object.entries(fieldErrors)
      .filter(([, messages]) => messages.length > 0)
      .map(([field, messages]) => [field, messages[0]]),
  );
}

export function CreateClaimForm() {
  const create = useCreateClaim();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [created, setCreated] = useState<ClaimDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFieldErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const reset = () => {
    setForm({ ...EMPTY_FORM, serviceDate: todayISODate() });
    setCreated(null);
    setError(null);
    setFieldErrors({});
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!form.patientName.trim() || form.patientName.trim().length < 2) {
      setFieldErrors({ patientName: "Enter the patient full name." });
      return;
    }
    if (!form.amountBilled || Number(form.amountBilled) <= 0) {
      setFieldErrors({ amountBilled: "Enter an amount greater than zero." });
      return;
    }

    const payload: CreateClaimPayload = {
      patientName: form.patientName.trim(),
      memberId: form.memberId.trim() || null,
      serviceDate: form.serviceDate,
      serviceType: form.serviceType.trim(),
      cptCode: form.cptCode.trim().toUpperCase(),
      cptModifier: form.cptModifier.trim() || null,
      icdCode: form.icdCode.trim().toUpperCase(),
      diagnosisLabel: form.diagnosisLabel.trim(),
      placeOfService: form.placeOfService,
      providerName: form.providerName.trim(),
      insurer: form.insurer,
      amountBilled: Number(form.amountBilled),
    };

    try {
      const claim = await create.mutateAsync(payload);
      setCreated(claim);
      toast.success(`Claim created for ${claim.patientName}`);
    } catch (caught) {
      setFieldErrors(extractFieldErrors(caught));
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not create the claim.",
      );
    }
  };

  if (created) {
    return (
      <div className="animate-fade-in rounded-xl border border-sage-200/80 bg-sage-50/35 p-6">
        <div className="flex flex-col items-center text-center">
          <div className="relative flex size-14 items-center justify-center">
            <span className="absolute inset-0 animate-ring-pulse rounded-full bg-sage-400/30" />
            <span className="relative flex size-12 animate-pop-in items-center justify-center rounded-full bg-sage-600 text-white shadow-lg shadow-sage-600/20">
              <CheckCircle2 className="size-6" />
            </span>
          </div>
          <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-sage-700">
            Claim created
          </p>
          <h3 className="mt-1 text-[19px] font-semibold tracking-[-0.02em] text-ink">
            {created.patientName} is in the queue
          </h3>
          <p className="mt-1 max-w-md text-[11.5px] leading-5 text-ink-muted">
            The claim was created as{" "}
            <span className="font-semibold text-gold-700">Pending</span> and the
            filing deadline was generated from {created.insurerLabel} rules.
          </p>
        </div>

        <div className="mx-auto mt-5 max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
          <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 p-4 sm:grid-cols-3">
            <CreatedField label="Claim ID" value={shortId(created.id)} mono />
            <CreatedField label="Payer" value={created.insurerLabel} />
            <CreatedField label="Service date" value={formatDate(created.serviceDate)} />
            <CreatedField
              label="Amount billed"
              value={formatCurrency(created.amountBilled)}
            />
            <CreatedField
              label="Filing deadline"
              value={formatDate(created.filingDeadline)}
            />
            <CreatedField label="Status" value="Pending" />
          </div>
          <div className="flex items-center gap-1.5 border-t border-line bg-canvas-deep/40 px-4 py-2.5 text-[10px] text-ink-muted/70">
            <ShieldCheck className="size-3 text-sage-700" />
            An audit entry was written automatically.
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button asChild size="sm">
            <Link href={`/dashboard?claim=${created.id}`}>
              Open claim file
              <ArrowRight />
            </Link>
          </Button>
          <Button size="sm" variant="secondary" onClick={reset}>
            <Plus />
            Create another claim
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
      <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas-deep/35 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-gold-50 text-gold-700 ring-1 ring-inset ring-gold-200">
              <FilePlus2 className="size-4" />
            </span>
            <div>
              <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">
                New claim intake
              </h2>
              <p className="text-[11px] text-ink-muted">
                Payer label and filing deadline are derived server-side.
              </p>
            </div>
          </div>
          <Badge variant="gold" className="gap-1">
            <Sparkles className="size-2.5" />
            Rules automated
          </Badge>
        </div>

        <form onSubmit={submit} className="p-5">
          {error && (
            <div className="mb-4 rounded-lg border border-clay-200 bg-clay-50 px-3 py-2.5 text-[11.5px] text-clay-700">
              {error}
            </div>
          )}

          <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <Field
              label="Patient name"
              htmlFor="patientName"
              error={fieldErrors.patientName}
              className="sm:col-span-2"
            >
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted/70" />
                <Input
                  id="patientName"
                  value={form.patientName}
                  onChange={(event) => update("patientName", event.target.value)}
                  placeholder="e.g. Maya Thompson"
                  className="h-10 pl-9"
                  autoComplete="off"
                  aria-invalid={Boolean(fieldErrors.patientName)}
                />
              </div>
            </Field>

            <Field
              label="Member ID"
              htmlFor="memberId"
              error={fieldErrors.memberId}
              hint="Optional · from enrollment"
              className="sm:col-span-2"
            >
              <Input
                id="memberId"
                value={form.memberId}
                onChange={(event) => update("memberId", event.target.value)}
                placeholder="e.g. TX-123456789"
                maxLength={50}
                className="h-10 font-mono"
                autoComplete="off"
                aria-invalid={Boolean(fieldErrors.memberId)}
              />
            </Field>

            <Field
              label="Service date"
              htmlFor="serviceDate"
              error={fieldErrors.serviceDate}
            >
              <Input
                id="serviceDate"
                type="date"
                value={form.serviceDate}
                onChange={(event) => update("serviceDate", event.target.value)}
                className="h-10"
                aria-invalid={Boolean(fieldErrors.serviceDate)}
              />
            </Field>

            <Field
              label="Amount billed"
              htmlFor="amountBilled"
              error={fieldErrors.amountBilled}
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-ink-muted/70">
                  $
                </span>
                <Input
                  id="amountBilled"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.amountBilled}
                  onChange={(event) => update("amountBilled", event.target.value)}
                  placeholder="0.00"
                  className="h-10 pl-7 text-right tabular-nums"
                  aria-invalid={Boolean(fieldErrors.amountBilled)}
                />
              </div>
            </Field>

            <Field
              label="Service type"
              htmlFor="serviceType"
              error={fieldErrors.serviceType}
              className="sm:col-span-2"
            >
              <Input
                id="serviceType"
                value={form.serviceType}
                onChange={(event) => update("serviceType", event.target.value)}
                placeholder="e.g. Individual therapy — 60 minutes"
                className="h-10"
                aria-invalid={Boolean(fieldErrors.serviceType)}
              />
            </Field>

            <Field
              label="CPT code"
              htmlFor="cptCode"
              error={fieldErrors.cptCode}
            >
              <Input
                id="cptCode"
                value={form.cptCode}
                onChange={(event) => update("cptCode", event.target.value)}
                placeholder="90837"
                maxLength={5}
                className="h-10 font-mono uppercase"
                aria-invalid={Boolean(fieldErrors.cptCode)}
              />
            </Field>

            <Field
              label="CPT modifier"
              htmlFor="cptModifier"
              error={fieldErrors.cptModifier}
            >
              <Input
                id="cptModifier"
                value={form.cptModifier}
                onChange={(event) => update("cptModifier", event.target.value)}
                placeholder="Optional · e.g. 95"
                maxLength={2}
                className="h-10 font-mono uppercase"
                aria-invalid={Boolean(fieldErrors.cptModifier)}
              />
            </Field>

            <Field label="ICD-10 code" htmlFor="icdCode" error={fieldErrors.icdCode}>
              <Input
                id="icdCode"
                value={form.icdCode}
                onChange={(event) => update("icdCode", event.target.value)}
                placeholder="F33.2"
                className="h-10 font-mono uppercase"
                aria-invalid={Boolean(fieldErrors.icdCode)}
              />
            </Field>

            <Field
              label="Place of service"
              htmlFor="placeOfService"
              error={fieldErrors.placeOfService}
            >
              <Select
                value={form.placeOfService}
                onValueChange={(value) =>
                  update("placeOfService", value as "02" | "11")
                }
              >
                <SelectTrigger id="placeOfService" className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="02">02 — Telehealth</SelectItem>
                  <SelectItem value="11">11 — Office</SelectItem>
                </SelectContent>
              </Select>
            </Field>

            <Field
              label="Diagnosis"
              htmlFor="diagnosisLabel"
              error={fieldErrors.diagnosisLabel}
              className="sm:col-span-2"
            >
              <Input
                id="diagnosisLabel"
                value={form.diagnosisLabel}
                onChange={(event) =>
                  update("diagnosisLabel", event.target.value)
                }
                placeholder="e.g. Major depressive disorder, recurrent, severe"
                className="h-10"
                aria-invalid={Boolean(fieldErrors.diagnosisLabel)}
              />
            </Field>

            <Field
              label="Provider"
              htmlFor="providerName"
              error={fieldErrors.providerName}
            >
              <Input
                id="providerName"
                value={form.providerName}
                onChange={(event) => update("providerName", event.target.value)}
                placeholder="e.g. Dr. Alina Reyes, LCSW"
                className="h-10"
                aria-invalid={Boolean(fieldErrors.providerName)}
              />
            </Field>

            <Field
              label="Insurance payer"
              htmlFor="insurer"
              error={fieldErrors.insurer}
            >
              <Select
                value={form.insurer}
                onValueChange={(value) => update("insurer", value as Insurer)}
              >
                <SelectTrigger id="insurer" className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INSURER_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-[10px] text-ink-muted/70">
              <ClipboardCheck className="size-3 text-gold-700" />
              New claims start as Pending and enter the deadline queue.
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={reset}
                disabled={create.isPending}
              >
                Clear
              </Button>
              <Button type="submit" size="sm" loading={create.isPending}>
                <FilePlus2 />
                Create claim
              </Button>
            </div>
          </div>
        </form>
      </div>

      <aside className="space-y-3">
        <div className="overflow-hidden rounded-xl border border-line bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-muted/70">
              Intake preview
            </p>
            <span className="rounded-full border border-line bg-canvas/60 px-1.5 py-0.5 text-[9px] font-medium text-ink-muted">
              Draft
            </span>
          </div>

          <p className="mt-2.5 truncate font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">
            {form.patientName.trim() || "New patient"}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10px] text-ink-muted">
            <Building2 className="size-3 shrink-0" />
            {INSURER_LABELS[form.insurer]}
          </p>

          <div className="mt-4 flex items-end justify-between gap-3 border-t border-dashed border-line pt-3">
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
                Billed
              </p>
              <p className="mt-0.5 font-display text-[24px] font-semibold leading-none tabular-nums tracking-[-0.035em] text-ink">
                {form.amountBilled
                  ? formatCurrency(Number(form.amountBilled))
                  : "$0.00"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
                Service
              </p>
              <p className="mt-0.5 text-[10.5px] font-medium text-ink">
                {form.serviceDate ? formatDate(form.serviceDate) : "—"}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md border border-line bg-canvas/60 px-1.5 py-0.5 font-mono text-[9.5px] text-ink-muted">
              {form.cptCode.trim().toUpperCase() || "CPT"}
            </span>
            <span className="rounded-md border border-line bg-canvas/60 px-1.5 py-0.5 font-mono text-[9.5px] text-ink-muted">
              {form.icdCode.trim().toUpperCase() || "ICD-10"}
            </span>
            <span className="rounded-md border border-line bg-canvas/60 px-1.5 py-0.5 text-[9.5px] text-ink-muted">
              POS {form.placeOfService}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-sage-50 px-2.5 py-2 text-[9.5px] text-sage-700 ring-1 ring-inset ring-sage-200/60">
            <ShieldCheck className="size-3 shrink-0" />
            Filing deadline derived from payer rules
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.11em] text-ink-muted/70">
            <Sparkles className="size-3 text-gold-700" />
            What happens next
          </p>
          <ol className="mt-2.5 space-y-2">
            {[
              "Claim created as Pending with a filing deadline snapshot.",
              "Audit entry written with the actor from this session.",
              "Claim appears in the deadline-sorted queue immediately.",
            ].map((step, index) => (
              <li key={step} className="flex gap-2 text-[10.5px] leading-4 text-ink-muted">
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-gold-50 text-[9px] font-bold text-gold-700 ring-1 ring-inset ring-gold-200">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-dashed border-line bg-canvas-deep/40 p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold text-ink-muted">
            <CalendarDays className="size-3.5 text-ink-muted/70" />
            Demo environment
          </p>
          <p className="mt-1 text-[10px] leading-4 text-ink-muted">
            Claims are stored in the local Athon database. No clearinghouse or
            payer is contacted.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className={cn(error && "text-clay-700")}>
          {label}
        </Label>
        {hint && <span className="text-[9.5px] text-ink-muted/70">{hint}</span>}
      </div>
      {children}
      {error && (
        <p className="mt-1 text-[10px] font-medium text-clay-700">{error}</p>
      )}
    </div>
  );
}

function CreatedField({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-muted/70">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 truncate text-[11.5px] font-medium text-ink",
          mono && "font-mono",
        )}
        title={value}
      >
        {value}
      </p>
    </div>
  );
}
