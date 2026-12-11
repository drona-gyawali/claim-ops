import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Code2,
  Layers3,
  Workflow,
  type LucideIcon,
} from "lucide-react";

const RESOURCES: Array<{
  title: string;
  description: string;
  tag: string;
  href: string;
  icon: LucideIcon;
}> = [
  {
    title: "Product overview",
    description:
      "What the workspace does, who it is for, and which surfaces are in the demo.",
    tag: "Product guide",
    href: "/docs#product-overview",
    icon: BookOpen,
  },
  {
    title: "System architecture",
    description:
      "How the Next.js app, PostgreSQL, deadline engine, and AI fallback fit together.",
    tag: "Technical reference",
    href: "/docs#architecture",
    icon: Layers3,
  },
  {
    title: "Workflow documentation",
    description:
      "Deadline rules, claim statuses, the ERA 835 simulation, appeals, and reconciliation.",
    tag: "Operations reference",
    href: "/docs#workflows",
    icon: Workflow,
  },
  {
    title: "Developer documentation",
    description:
      "Local setup, commands, environment variables, and the API endpoint index.",
    tag: "Developer setup",
    href: "/docs#developer",
    icon: Code2,
  },
];

export function ResourcesSection() {
  return (
    <section
      id="resources"
      className="scroll-mt-24 pb-20 sm:pb-24 lg:pb-28"
    >
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              Resources
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.25rem,4.3vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-balance text-ink">
              The details, when you need them.
            </h2>
          </div>
          <Link
            href="/docs"
            className="group inline-flex items-center gap-2 text-[11.5px] font-semibold text-ink-muted transition-colors hover:text-ink lg:pb-2"
          >
            Open documentation
            <ArrowUpRight className="size-3.5 text-gold-700 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {RESOURCES.map((resource) => {
            const Icon = resource.icon;
            return (
              <Link
                key={resource.title}
                href={resource.href}
                className="group relative flex gap-4 rounded-2xl border border-line/90 bg-surface p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-gold-300 hover:shadow-card-hover sm:p-6"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-canvas-deep/55 text-gold-800 transition-colors group-hover:bg-gold-50">
                  <Icon className="size-4" strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-[14px] font-semibold text-ink">
                      {resource.title}
                    </span>
                    <ArrowUpRight className="size-3.5 shrink-0 text-ink-muted/25 transition-all group-hover:text-gold-700" />
                  </span>
                  <span className="mt-1.5 block max-w-md text-[11.5px] leading-5 text-ink-muted">
                    {resource.description}
                  </span>
                  <span className="mt-4 block text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-muted/55">
                    {resource.tag}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
