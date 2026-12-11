import {
  ArrowRight,
  Check,
  CircleAlert,
  FileCheck2,
  Sparkles,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

function WindowLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line/80 bg-canvas/70 px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
      {children}
    </span>
  );
}

export function ClaimsQueuePreview() {
  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-muted/60">
            Claims queue
          </p>
          <p className="mt-0.5 font-display text-[22px] font-semibold tracking-[-0.03em] text-ink">
            Claims
          </p>
        </div>
        <WindowLabel>30 synthetic claims</WindowLabel>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <MiniStat label="Open claims" value="30" note="7 awaiting action" />
        <MiniStat
          label="At risk"
          value="$4,982"
          note="Recoverable only"
          accent="clay"
        />
        <MiniStat
          label="Due soon"
          value="2"
          note="Inside 10 days"
          accent="gold"
          pulse
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-line/90 bg-surface">
        <div className="flex items-center justify-between border-b border-line/80 bg-canvas/40 px-3 py-2">
          <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
            Earliest deadline first
          </p>
          <p className="text-[8.5px] text-ink-muted/55">Search · Payer · Urgency</p>
        </div>
        <div className="grid grid-cols-[1.3fr_1fr_auto] gap-2 border-b border-line/60 px-3 py-1.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-muted/45">
          <span>Patient</span>
          <span>Payer</span>
          <span className="text-right">Deadline</span>
        </div>
        <QueueRow
          initials="MR"
          patient="Marcus Reed"
          service="Telehealth therapy"
          payer="Molina Healthcare"
          code="CO-4"
          urgency="clay"
          days="4 days"
        />
        <QueueRow
          initials="JA"
          patient="J. Alvarez"
          service="Individual therapy"
          payer="Texas Medicaid"
          code="Pending"
          urgency="gold"
          days="12 days"
        />
        <QueueRow
          initials="SP"
          patient="S. Patel"
          service="Family therapy"
          payer="Superior HealthPlan"
          code="CO-197"
          urgency="sage"
          days="31 days"
        />
      </div>

      <div className="mt-auto flex items-center justify-between text-[9px] text-ink-muted/60">
        <span>URL-addressable claim sheets</span>
        <span className="inline-flex items-center gap-1 font-semibold text-gold-800">
          Next best action built in
          <ArrowRight className="size-2.5" />
        </span>
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  note,
  accent = "teal",
  pulse = false,
}: {
  label: string;
  value: string;
  note: string;
  accent?: "teal" | "clay" | "gold";
  pulse?: boolean;
}) {
  const accentClasses = {
    teal: "text-teal-800",
    clay: "text-clay-700",
    gold: "text-gold-700",
  };

  return (
    <div className="rounded-xl border border-line/90 bg-surface p-2.5">
      <div className="flex items-center gap-1">
        <p className="text-[7.5px] font-semibold uppercase tracking-[0.08em] text-ink-muted/60">
          {label}
        </p>
        {pulse && (
          <span className="ml-auto size-1.5 rounded-full bg-clay-500" />
        )}
      </div>
      <p
        className={cn(
          "mt-1.5 font-display text-[21px] font-semibold leading-none tracking-[-0.04em] tabular-nums",
          accentClasses[accent],
        )}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-[8px] text-ink-muted/65">{note}</p>
    </div>
  );
}

function QueueRow({
  initials,
  patient,
  service,
  payer,
  code,
  urgency,
  days,
}: {
  initials: string;
  patient: string;
  service: string;
  payer: string;
  code: string;
  urgency: "clay" | "gold" | "sage";
  days: string;
}) {
  const dot = {
    clay: "bg-clay-500",
    gold: "bg-gold-500",
    sage: "bg-sage-500",
  }[urgency];

  return (
    <div className="grid grid-cols-[1.3fr_1fr_auto] items-center gap-2 border-b border-line/50 px-3 py-2 last:border-0">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-canvas-deep/70 text-[7.5px] font-bold text-ink-muted">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[10px] font-semibold text-ink">{patient}</p>
          <p className="truncate text-[8px] text-ink-muted/70">{service}</p>
        </div>
      </div>
      <div className="min-w-0">
        <p className="truncate text-[9px] font-medium text-ink-muted">{payer}</p>
        <p className="text-[8px] text-ink-muted/50">{code}</p>
      </div>
      <div className="flex items-center justify-end gap-1.5">
        <span className={cn("size-1.5 rounded-full", dot)} />
        <span className="text-[9px] font-semibold tabular-nums text-ink">
          {days}
        </span>
      </div>
    </div>
  );
}

export function DenialPreview() {
  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-clay-50 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em] text-clay-700 ring-1 ring-inset ring-clay-200">
              Denied
            </span>
            <span className="text-[9px] text-ink-muted/60">CO-197</span>
          </div>
          <p className="mt-1.5 font-display text-[23px] font-semibold tracking-[-0.03em] text-ink">
            Marcus Reed
          </p>
          <p className="text-[9.5px] text-ink-muted">
            Molina Healthcare TX · Telehealth therapy · $335.00
          </p>
        </div>
        <WindowLabel>Claim detail</WindowLabel>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[1.35fr_1fr]">
        <div className="rounded-xl border border-line/90 bg-surface p-3">
          <div className="flex items-center gap-1.5">
            <CircleAlert className="size-3.5 text-clay-600" />
            <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-ink-muted/70">
              Denial analysis
            </p>
          </div>
          <p className="mt-2 text-[11px] font-semibold leading-4 text-ink">
            Prior authorization not obtained
          </p>
          <p className="mt-1 text-[9px] leading-4 text-ink-muted">
            The payer requires authorization for this service. The claim record
            does not show an active auth on the service date.
          </p>

          <div className="mt-2.5 space-y-1.5 border-t border-line/70 pt-2.5">
            <PlanStep number="1" title="Verify authorization on file" />
            <PlanStep number="2" title="Appeal with the authorization on file" />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="rounded-xl border border-sage-200 bg-sage-50/70 p-3">
            <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-sage-700/70">
              Success likelihood
            </p>
            <p className="mt-1 font-display text-[24px] font-semibold leading-none text-sage-800">
              High
            </p>
            <p className="mt-1 text-[8.5px] leading-3.5 text-sage-700/80">
              Auth exists for the service period.
            </p>
          </div>
          <div className="rounded-xl border border-line/90 bg-canvas/50 p-2.5">
            <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-muted/55">
              Grounded in
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {["Claim record", "Payer rules", "Auth history"].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-line bg-surface px-1.5 py-0.5 text-[7.5px] font-medium text-ink-muted"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto space-y-2.5">
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-line/70 bg-canvas/35 px-3 py-2 text-[8px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-ink-muted/55">Prior auth</span>
            <span className="font-semibold text-ink">Required</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-l border-line/70 pl-3">
            <span className="text-ink-muted/55">Retro auth</span>
            <span className="font-semibold text-gold-800">Not allowed</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[8.5px] text-ink-muted/60">
          <Check className="size-3 text-sage-600" />
          Decision support. A person confirms every step before submission.
        </div>
      </div>
    </div>
  );
}

function PlanStep({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-ink text-[7.5px] font-bold text-gold-200">
        {number}
      </span>
      <p className="text-[8.5px] font-medium text-ink-muted">{title}</p>
    </div>
  );
}

export function AppealPreview() {
  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-muted/60">
            Appeal workflow
          </p>
          <p className="mt-0.5 font-display text-[22px] font-semibold tracking-[-0.03em] text-ink">
            Appeal packet
          </p>
        </div>
        <WindowLabel>
          <span className="size-1 rounded-full bg-sage-500" />
          In-app submission
        </WindowLabel>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[0.78fr_1.22fr]">
        <div className="rounded-xl border border-line/90 bg-canvas/45 p-3">
          <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-ink-muted/55">
            Claim snapshot
          </p>
          <p className="mt-1.5 text-[11px] font-semibold text-ink">Olivia Ramirez</p>
          <p className="text-[8.5px] text-ink-muted">UnitedHealthcare</p>

          <dl className="mt-2.5 space-y-1.5 border-t border-line/70 pt-2 text-[8px]">
            <SnapshotRow label="Denial" value="CO-29" />
            <SnapshotRow label="Billed" value="$250.00" />
            <SnapshotRow label="Appeal due" value="Jun 5, 2027" />
          </dl>

          <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-gold-50 px-2 py-1.5 ring-1 ring-inset ring-gold-200/60">
            <span className="size-1.5 rounded-full bg-gold-500" />
            <p className="text-[8px] font-semibold text-gold-800">
              177 days left · Timely filing
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-line/90 bg-surface">
          <div className="flex items-center justify-between border-b border-line/70 px-3 py-2">
            <div className="flex items-center gap-1.5">
              <FileCheck2 className="size-3 text-gold-700" />
              <p className="text-[9px] font-semibold text-ink">Appeal letter</p>
              <span className="rounded-full bg-gold-50 px-1.5 py-0.5 text-[7px] font-semibold text-gold-800">
                AI-assisted
              </span>
            </div>
            <div className="flex items-center gap-2 text-[7.5px] font-medium text-ink-muted/60">
              <span>Edit</span>
              <span>Copy</span>
              <span>PDF</span>
            </div>
          </div>
          <div className="px-3 py-2.5 font-display text-[9.5px] leading-[1.7] text-ink-muted">
            <p>To the Appeals Department,</p>
            <p className="mt-1">
              I am requesting reconsideration of claim #22222222 for services
              provided on October 31, 2026. The original submission occurred
              within the 90-day filing window...
            </p>
            <div className="mt-2 space-y-1.5" aria-hidden>
              <span className="block h-1.5 w-[92%] rounded-full bg-canvas-deep" />
              <span className="block h-1.5 w-[84%] rounded-full bg-canvas-deep" />
              <span className="block h-1.5 w-[62%] rounded-full bg-canvas-deep" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-[8.5px] text-ink-muted/65">
        <span>Review → edit → submit → receipt</span>
        <span className="inline-flex items-center gap-1 font-semibold text-sage-700">
          <Check className="size-3" />
          Audit entry written
        </span>
      </div>
    </div>
  );
}

function SnapshotRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-ink-muted/65">{label}</dt>
      <dd className="font-semibold tabular-nums text-ink">{value}</dd>
    </div>
  );
}

const BUCKETS = [
  {
    label: "Contractual adjustment",
    amount: "$100.00",
    width: "41.7%",
    note: "Not recoverable",
    color: "bg-ink-muted/25",
  },
  {
    label: "Patient responsibility",
    amount: "$40.00",
    width: "16.7%",
    note: "Not recoverable",
    color: "bg-sage-400",
  },
  {
    label: "Denied amount",
    amount: "$50.00",
    width: "20.8%",
    note: "Recoverable",
    color: "bg-clay-400",
  },
  {
    label: "Underpayment",
    amount: "$30.00",
    width: "12.5%",
    note: "Recoverable",
    color: "bg-gold-500",
  },
  {
    label: "Unexplained difference",
    amount: "$20.53",
    width: "8.3%",
    note: "Recoverable",
    color: "bg-teal-500",
  },
];

export function ReconciliationPreview() {
  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-muted/60">
            Payment review
          </p>
          <p className="mt-0.5 font-display text-[22px] font-semibold tracking-[-0.03em] text-ink">
            Payment reconciliation
          </p>
        </div>
        <WindowLabel>
          <Sparkles className="size-2.5 text-gold-600" />
          ERA 835 source
        </WindowLabel>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl bg-teal-950 px-4 py-3.5 text-canvas">
        <div>
          <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-canvas/50">
            Recoverable at risk
          </p>
          <p className="mt-1 text-[9px] text-canvas/50">
            Denied + underpaid + unexplained
          </p>
        </div>
        <p className="font-display text-[27px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-gold-300">
          $100.53
        </p>
      </div>

      <div className="rounded-xl border border-line/90 bg-surface p-3.5">
        <div className="flex items-center justify-between text-[8.5px] text-ink-muted/60">
          <span>Billed $1,900.00</span>
          <span>Paid $1,659.47</span>
          <span className="font-semibold text-ink">
            Remaining $240.53
          </span>
        </div>
        <div className="mt-3 space-y-2">
          {BUCKETS.map((bucket) => (
            <div key={bucket.label}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className={cn("size-1.5 shrink-0 rounded-full", bucket.color)} />
                  <p className="truncate text-[8.5px] font-medium text-ink-muted">
                    {bucket.label}
                  </p>
                </div>
                <p className="shrink-0 text-[9px] font-semibold tabular-nums text-ink">
                  {bucket.amount}
                </p>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-canvas-deep/60">
                <div
                  className={cn("h-full rounded-full", bucket.color)}
                  style={{ width: bucket.width }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 text-[8.5px] text-ink-muted/60">
        <span className="inline-flex items-center gap-1">
          <Wallet className="size-3 text-gold-700" />
          Contractual and patient amounts stay out of at-risk totals.
        </span>
        <span className="hidden items-center gap-1 font-semibold text-ink-muted sm:inline-flex">
          Computed server-side
        </span>
      </div>
    </div>
  );
}
