"use client";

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
      className="relative scroll-mt-24 overflow-hidden pb-20 sm:pb-24 lg:pb-28"
    >
      {/* ambient glow, consistent with demo + principles sections */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 flex justify-center">
        <div className="size-[26rem] rounded-full bg-teal-400/10 blur-[120px]" />
      </div>

      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-700">
              <span className="h-px w-5 bg-gold-400/70" />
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
            <ArrowUpRight className="size-3.5 text-gold-700 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {RESOURCES.map((resource, index) => {
            const Icon = resource.icon;
            return (
              <Link
                key={resource.title}
                href={resource.href}
                style={{ animationDelay: `${index * 90}ms` }}
                className="group relative flex animate-[fade-up_0.5s_ease-out_both] gap-4 overflow-hidden rounded-2xl border border-line/90 bg-surface p-5 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-transparent hover:shadow-[0_20px_55px_-18px_rgba(201,162,39,0.4)] sm:p-6"
              >
                {/* hover gradient wash */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-gold-50/0 via-gold-50/0 to-gold-50/0 opacity-0 transition-opacity duration-300 group-hover:from-gold-50/80 group-hover:via-transparent group-hover:to-transparent group-hover:opacity-100" />

                {/* faint index numeral watermark */}
                <span className="pointer-events-none absolute -right-2 -top-3 font-display text-[64px] font-bold leading-none text-ink/[0.03] transition-colors duration-300 group-hover:text-gold-700/[0.07]">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-canvas-deep/55 text-gold-800 transition-all duration-300 group-hover:scale-110 group-hover:bg-gold-300 group-hover:text-teal-950 group-hover:shadow-md group-hover:shadow-gold-300/40">
                  <Icon className="size-4" strokeWidth={1.8} />
                </span>

                <span className="relative min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-[14px] font-semibold text-ink transition-colors duration-300 group-hover:text-gold-700">
                      {resource.title}
                    </span>
                    <ArrowUpRight className="size-3.5 shrink-0 text-ink-muted/25 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-gold-700" />
                  </span>
                  <span className="mt-1.5 block max-w-md text-[11.5px] leading-5 text-ink-muted">
                    {resource.description}
                  </span>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-muted/55">
                    <span className="size-1 rounded-full bg-gold-400/70" />
                    {resource.tag}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      <style jsx global>{`
        @keyframes fade-up {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </section>
  );
}