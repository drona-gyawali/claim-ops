import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Braces,
  Check,
  Code2,
  Database,
  FileText,
  Layers3,
  LockKeyhole,
  Server,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

export const metadata: Metadata = {
  title: "Documentation — Athon Billing",
  description:
    "Product overview, system architecture, workflow documentation, and developer setup for the Athon Billing demo.",
};

const CONTENTS = [
  { id: "product-overview", label: "Product overview" },
  { id: "architecture", label: "System architecture" },
  { id: "workflows", label: "Workflow documentation" },
  { id: "developer", label: "Developer documentation" },
];

const STACK = [
  "Next.js 15 · App Router",
  "React 19",
  "PostgreSQL 16",
  "Drizzle ORM",
  "Zod",
  "TanStack Query",
  "Tailwind CSS",
  "Vercel AI SDK",
];

const ENDPOINTS = [
  ["GET · POST", "/api/claims", "List, search, filter, and create claims"],
  ["GET · PATCH · DELETE", "/api/claims/:id", "Claim detail, updates, and deletion"],
  ["PATCH", "/api/claims/:id/reconciliation", "Save a paid-claim classification"],
  ["POST", "/api/claims/:id/fix", "Apply a correction"],
  ["POST", "/api/claims/:id/appeal", "Record an appeal submission"],
  ["POST", "/api/claims/:id/duplicate", "Void a duplicate denial"],
  ["GET", "/api/claims/:id/pdf", "Download a claim report"],
  ["GET", "/api/dashboard", "Summary totals and urgency counts"],
  ["POST", "/api/admin/claims", "Create a claim from the admin console"],
  ["PATCH", "/api/admin/claims/:id", "Record a manual claim update"],
  ["POST", "/api/admin/claims/:id/check", "Run the mock ERA 835 status check"],
  ["POST", "/api/ai/suggest", "Structured denial analysis"],
  ["POST", "/api/ai/appeal-letter", "Draft an appeal letter"],
  ["POST", "/api/ai/detect-fix", "Detect a coding fix"],
];

export default function DocsPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <section className="border-b border-line/70">
          <div className="mx-auto w-full max-w-[1320px] px-5 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
                  Resources
                </p>
                <h1 className="mt-4 font-display text-[clamp(2.8rem,6vw,4.6rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-balance text-ink">
                  Documentation
                </h1>
                <p className="mt-4 max-w-xl text-[14px] leading-7 text-ink-muted">
                  Product, architecture, workflows, and local setup. These are
                  the working notes behind the demo — not a separate marketing
                  site.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[10px] font-medium text-ink-muted">
                  <ShieldCheck className="size-3.5 text-sage-600" />
                  Synthetic data · no auth
                </span>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[10px] font-semibold text-ink-muted transition-colors hover:border-gold-300 hover:text-ink"
                >
                  Back to homepage
                  <ArrowUpRight className="size-3" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[1320px] px-5 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-16">
            <aside className="self-start lg:sticky lg:top-[100px]">
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-ink-muted/55">
                On this page
              </p>
              <nav aria-label="Documentation" className="mt-3 space-y-1">
                {CONTENTS.map((item, index) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-medium text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    <span className="font-display text-[9.5px] font-semibold text-ink-muted/35">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {item.label}
                    <ArrowRight className="ml-auto size-3 text-ink-muted/0 transition-colors group-hover:text-gold-700" />
                  </a>
                ))}
              </nav>

              <div className="mt-6 rounded-xl border border-line/90 bg-surface p-3.5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-muted/55">
                  Working links
                </p>
                <div className="mt-2 space-y-1.5">
                  <Link
                    href="/dashboard"
                    className="flex items-center justify-between text-[10.5px] font-medium text-ink-muted transition-colors hover:text-ink"
                  >
                    Claims dashboard
                    <ArrowUpRight className="size-3 text-gold-700" />
                  </Link>
                  <Link
                    href="/admin"
                    className="flex items-center justify-between text-[10.5px] font-medium text-ink-muted transition-colors hover:text-ink"
                  >
                    Admin console
                    <ArrowUpRight className="size-3 text-gold-700" />
                  </Link>
                </div>
              </div>
            </aside>

            <div className="min-w-0 space-y-16">
              <DocSection
                id="product-overview"
                number="01"
                icon={BookOpen}
                eyebrow="Product"
                title="Product overview"
              >
                <p>
                  Athon Billing is a revenue-cycle workspace for small Texas
                  behavioral health billing teams. It answers four questions in
                  one place:
                </p>

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {[
                    ["What needs attention now?", "Claims ranked by the earliest applicable deadline."],
                    ["What does the payer require?", "Rules, prior auth, portals, and source links beside the claim."],
                    ["What should we do next?", "Check status, fix a code, resubmit, appeal, or record a payment."],
                    ["What money is recoverable?", "A breakdown that separates write-offs from real at-risk revenue."],
                  ].map(([question, answer], index) => (
                    <div
                      key={question}
                      className="rounded-xl border border-line/90 bg-surface p-4"
                    >
                      <span className="font-display text-[10px] font-semibold text-gold-700">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="mt-1.5 text-[12px] font-semibold text-ink">
                        {question}
                      </p>
                      <p className="mt-1 text-[10.5px] leading-[1.6] text-ink-muted">
                        {answer}
                      </p>
                    </div>
                  ))}
                </div>

                <h3>Surfaces in the demo</h3>
                <div className="overflow-hidden rounded-xl border border-line/90 bg-surface">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead className="bg-canvas/60 text-[8.5px] uppercase tracking-[0.1em] text-ink-muted/60">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Route</th>
                        <th className="px-4 py-2.5 font-semibold">Surface</th>
                        <th className="hidden px-4 py-2.5 font-semibold sm:table-cell">
                          What it does
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      <tr>
                        <td className="px-4 py-3 font-mono text-[10px] text-gold-800">/dashboard</td>
                        <td className="px-4 py-3 font-semibold text-ink">Claims dashboard</td>
                        <td className="hidden px-4 py-3 text-ink-muted sm:table-cell">
                          KPI cards, deadline queue, filters, inline ERA checks.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-mono text-[10px] text-gold-800">/dashboard?claim=…</td>
                        <td className="px-4 py-3 font-semibold text-ink">Claim detail sheet</td>
                        <td className="hidden px-4 py-3 text-ink-muted sm:table-cell">
                          Deadlines, denial analysis, appeal packet, reconciliation, audit.
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-mono text-[10px] text-gold-800">/admin</td>
                        <td className="px-4 py-3 font-semibold text-ink">Admin console</td>
                        <td className="hidden px-4 py-3 text-ink-muted sm:table-cell">
                          Create claims, run status checks, record manual decisions.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <DemoNote>
                  Payer responses, appeal receipts, and payment traces are
                  simulated locally. No live payer, clearinghouse, or bank is
                  contacted. The app uses synthetic data, has no authentication,
                  and must not be used with real PHI.
                </DemoNote>
              </DocSection>

              <DocSection
                id="architecture"
                number="02"
                icon={Layers3}
                eyebrow="Architecture"
                title="System architecture"
              >
                <p>
                  A single Next.js application serves both the UI and the API.
                  Route handlers validate requests, services apply the business
                  rules, and PostgreSQL stores the claim, audit, and AI-cache
                  records.
                </p>

                <div className="mt-5 grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
                  <FlowCard
                    icon={Braces}
                    title="React UI"
                    body="Dashboard, claim sheet, admin console"
                  />
                  <FlowArrow />
                  <FlowCard
                    icon={Server}
                    title="Route handlers"
                    body="Zod validation and JSON responses"
                  />
                  <FlowArrow />
                  <FlowCard
                    icon={Database}
                    title="PostgreSQL"
                    body="Claims, audit trail, AI cache"
                  />
                </div>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  <ArchCard
                    icon={Workflow}
                    title="Rules and services"
                    body="Deadline engine, mock ERA 835 simulator, reconciliation, and audit helpers live in server-side modules."
                  />
                  <ArchCard
                    icon={Sparkles}
                    title="AI provider chain"
                    body="Providers are tried in the order you configure with AI_PROVIDER_CHAIN, then a deterministic rules engine. Responses are schema-validated and cached by claim fingerprint."
                  />
                  <ArchCard
                    icon={LockKeyhole}
                    title="No auth by design"
                    body="The demo is intentionally open and seeded with synthetic claims. It is not a production system of record."
                  />
                  <ArchCard
                    icon={Check}
                    title="Transactional writes"
                    body="Claim changes, status updates, appeal records, and audit entries commit or roll back together."
                  />
                </div>

                <h3>Stack</h3>
                <div className="flex flex-wrap gap-1.5">
                  {STACK.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-line bg-surface px-2.5 py-1 text-[9.5px] font-medium text-ink-muted"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </DocSection>

              <DocSection
                id="workflows"
                number="03"
                icon={Workflow}
                eyebrow="Workflows"
                title="Workflow documentation"
              >
                <p>
                  One claim can move through four connected workflows. Deadline
                  calculations use calendar days and the rules bundled with the
                  demo.
                </p>

                <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    ["01", "Submitted", "Pending claim enters the filing clock."],
                    ["02", "Payer response", "Paid, denied, or still processing."],
                    ["03", "Resolve", "Correct a code, resubmit, or prepare an appeal."],
                    ["04", "Reconcile", "Classify the payment and find recoverable money."],
                  ].map(([number, title, body], index) => (
                    <div
                      key={number}
                      className="relative rounded-xl border border-line/90 bg-surface p-3.5"
                    >
                      <span className="font-display text-[10px] font-semibold text-gold-700">
                        {number}
                      </span>
                      <p className="mt-1.5 text-[11.5px] font-semibold text-ink">
                        {title}
                      </p>
                      <p className="mt-1 text-[10px] leading-4 text-ink-muted">
                        {body}
                      </p>
                      {index < 3 && (
                        <ArrowRight className="absolute -right-2 top-1/2 hidden size-3 -translate-y-1/2 text-line xl:block" />
                      )}
                    </div>
                  ))}
                </div>

                <h3>Deadline clocks</h3>
                <div className="overflow-hidden rounded-xl border border-line/90 bg-surface">
                  <table className="w-full border-collapse text-left text-[11px]">
                    <thead className="bg-canvas/60 text-[8.5px] uppercase tracking-[0.1em] text-ink-muted/60">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Claim status</th>
                        <th className="px-4 py-2.5 font-semibold">Clock used</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70 text-[10.5px]">
                      {[
                        ["Pending", "Filing deadline from date of service"],
                        ["Denied", "Appeal, plus correction for coding errors and missing information"],
                        ["Corrected", "Correction, falling back to filing"],
                        ["Appeal in progress", "Appeal, falling back to filing"],
                        ["Paid · appeal denied · void", "No active clock"],
                      ].map(([status, clock]) => (
                        <tr key={status}>
                          <td className="px-4 py-2.5 font-semibold text-ink">{status}</td>
                          <td className="px-4 py-2.5 text-ink-muted">{clock}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h3>ERA 835 status check</h3>
                <p>
                  The mock engine simulates a payer decision locally and writes
                  the result to the claim plus an audit entry. It never contacts
                  a payer or parses a real X12 file.
                </p>
                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  {[
                    ["50%", "Paid", "80–95% of billed"],
                    ["10%", "Pending", "No status change"],
                    ["40%", "Denied", "Payer-specific reasons"],
                  ].map(([value, label, note]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-line/90 bg-surface p-3.5"
                    >
                      <p className="font-display text-[24px] font-semibold leading-none tracking-[-0.04em] text-ink">
                        {value}
                      </p>
                      <p className="mt-2 text-[10px] font-semibold text-ink">{label}</p>
                      <p className="mt-0.5 text-[9px] text-ink-muted">{note}</p>
                    </div>
                  ))}
                </div>

                <h3>Payment reconciliation</h3>
                <p>
                  A billed amount is split into categories that are not
                  interchangeable:
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl border border-line/90 bg-ink px-4 py-3.5 font-mono text-[10px] leading-5 text-canvas/75">
{`billed = paid
       + contractual adjustment
       + patient responsibility
       + denied amount
       + underpayment
       + unexplained difference`}
                </pre>
                <p className="mt-3">
                  Only denied, underpaid, and unexplained amounts count as
                  recoverable at risk. Contractual write-offs and patient
                  responsibility are excluded, and appeal-denied balances are not
                  counted as recoverable.
                </p>

                <DemoNote>
                  Every action — claim creation, status change, correction,
                  appeal, ERA check, and reconciliation review — writes an audit
                  entry with an actor and timestamp. The demo uses{" "}
                  <span className="font-semibold text-ink">Adi · Billing</span> as
                  the web UI actor.
                </DemoNote>
              </DocSection>

              <DocSection
                id="developer"
                number="04"
                icon={Code2}
                eyebrow="Developers"
                title="Developer documentation"
              >
                <h3>Run locally</h3>
                <p>
                  Prerequisites: Node.js 20+ and PostgreSQL 16, or Docker.
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl border border-line/90 bg-ink px-4 py-3.5 font-mono text-[10px] leading-5 text-canvas/75">
{`npm install
cp .env.example .env.local
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev`}
                </pre>
                <p className="mt-3">
                  Open{" "}
                  <Link href="/dashboard" className="font-semibold text-gold-800 underline-offset-4 hover:underline">
                    /dashboard
                  </Link>{" "}
                  for the claims queue and{" "}
                  <Link href="/admin" className="font-semibold text-gold-800 underline-offset-4 hover:underline">
                    /admin
                  </Link>{" "}
                  for the admin console.
                </p>

                <h3>Checks</h3>
                <div className="flex flex-wrap gap-1.5">
                  {["npm run typecheck", "npm run lint", "npm run test", "npm run build"].map(
                    (command) => (
                      <code
                        key={command}
                        className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-[9.5px] text-ink-muted"
                      >
                        {command}
                      </code>
                    ),
                  )}
                </div>

                <h3>Environment</h3>
                <div className="overflow-hidden rounded-xl border border-line/90 bg-surface">
                  <table className="w-full border-collapse text-left text-[10.5px]">
                    <thead className="bg-canvas/60 text-[8.5px] uppercase tracking-[0.1em] text-ink-muted/60">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Variable</th>
                        <th className="px-4 py-2.5 font-semibold">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {[
                        ["DATABASE_URL", "PostgreSQL connection string"],
                        ["AI_PROVIDER_CHAIN", "Comma-separated provider order you choose"],
                        ["AI_DISABLE_EXTERNAL", "Forces the deterministic rules fallback"],
                        ["NEXT_PUBLIC_APP_URL", "Public URL for links and deployment"],
                      ].map(([name, purpose]) => (
                        <tr key={name}>
                          <td className="px-4 py-2.5 font-mono text-[9.5px] text-gold-800">
                            {name}
                          </td>
                          <td className="px-4 py-2.5 text-ink-muted">{purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <h3>Endpoint index</h3>
                <div className="overflow-hidden rounded-xl border border-line/90 bg-surface">
                  <table className="w-full border-collapse text-left text-[10.5px]">
                    <thead className="bg-canvas/60 text-[8.5px] uppercase tracking-[0.1em] text-ink-muted/60">
                      <tr>
                        <th className="hidden px-4 py-2.5 font-semibold sm:table-cell">Method</th>
                        <th className="px-4 py-2.5 font-semibold">Path</th>
                        <th className="hidden px-4 py-2.5 font-semibold md:table-cell">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {ENDPOINTS.map(([method, path, purpose]) => (
                        <tr key={path + method}>
                          <td className="hidden px-4 py-2.5 text-[8.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted/55 sm:table-cell">
                            {method}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[9.5px] text-gold-800">
                            {path}
                          </td>
                          <td className="hidden px-4 py-2.5 text-ink-muted md:table-cell">
                            {purpose}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <DemoNote>
                  The API returns JSON except for the claim PDF. AI calls use a
                  provider cascade and fall back to a deterministic rules engine;
                  the full local setup and API conventions live in the project
                  README.
                </DemoNote>
              </DocSection>

              <div className="flex flex-col gap-4 rounded-2xl border border-line/90 bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gold-50 text-gold-800 ring-1 ring-inset ring-gold-200/70">
                    <FileText className="size-4" />
                  </span>
                  <div>
                    <p className="text-[12px] font-semibold text-ink">
                      Ready to see the queue?
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-ink-muted">
                      Open the demo with synthetic claims and full workflows.
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-teal-900 px-5 text-[11.5px] font-semibold text-canvas transition-colors hover:bg-teal-800"
                >
                  Open demo dashboard
                  <ArrowUpRight className="size-3.5 text-gold-300" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function DocSection({
  id,
  number,
  icon: Icon,
  eyebrow,
  title,
  children,
}: {
  id: string;
  number: string;
  icon: React.ComponentType<{ className?: string }>;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-xl border border-line bg-surface text-gold-800 shadow-sm">
          <Icon className="size-4" />
        </span>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-gold-700">
            {eyebrow} · {number}
          </p>
          <h2 className="mt-0.5 font-display text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]">
            {title}
          </h2>
        </div>
      </div>
      <div className="mt-5 max-w-3xl text-[12.5px] leading-6 text-ink-muted [&_h3]:mb-2.5 [&_h3]:mt-8 [&_h3]:text-[10px] [&_h3]:font-semibold [&_h3]:uppercase [&_h3]:tracking-[0.14em] [&_h3]:text-ink-muted/60 [&_p]:leading-6">
        {children}
      </div>
    </section>
  );
}

function DemoNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 flex items-start gap-3 rounded-xl border border-gold-200/80 bg-gold-50/55 p-4">
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-800" />
      <p className="text-[10.5px] leading-5 text-ink-muted">{children}</p>
    </div>
  );
}

function FlowCard({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-line/90 bg-surface p-3.5">
      <span className="flex size-7 items-center justify-center rounded-lg bg-canvas-deep/60 text-gold-800">
        <Icon className="size-3.5" />
      </span>
      <p className="mt-2.5 text-[10.5px] font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-[9px] leading-4 text-ink-muted">{body}</p>
    </div>
  );
}

function FlowArrow() {
  return (
    <div className="flex items-center justify-center py-1 text-line md:py-0">
      <ArrowRight className="hidden size-3.5 md:block" />
      <ArrowDown className="size-3.5 md:hidden" />
    </div>
  );
}

function ArchCard({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line/90 bg-surface p-3.5">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-canvas-deep/60 text-gold-800">
        <Icon className="size-3.5" />
      </span>
      <div>
        <p className="text-[10.5px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[9.5px] leading-4 text-ink-muted">{body}</p>
      </div>
    </div>
  );
}
