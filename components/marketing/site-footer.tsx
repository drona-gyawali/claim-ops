import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { Wordmark } from "@/components/marketing/wordmark";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Claims dashboard", href: "/dashboard" },
      { label: "Admin console", href: "/admin" },
      { label: "Product overview", href: "/docs#product-overview" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { label: "Payer scenarios", href: "/#solutions" },
      { label: "Deadline workflow", href: "/docs#workflows" },
      { label: "Payment reconciliation", href: "/docs#workflows" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "System architecture", href: "/docs#architecture" },
      { label: "Developer setup", href: "/docs#developer" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line/80 bg-surface/60">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Wordmark />
            <p className="mt-4 text-[13px] leading-6 text-ink-muted">
              Claims operations and payment reconciliation for Texas community
              behavioral health organizations.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-canvas/80 px-3 py-1.5 text-[10px] font-medium text-ink-muted">
              <ShieldCheck className="size-3.5 text-sage-600" />
              Synthetic demo · no live payer connections
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted/65">
                  {column.title}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="group inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-muted transition-colors hover:text-ink"
                      >
                        {link.label}
                        <ArrowUpRight className="size-3 text-ink-muted/0 transition-all group-hover:text-gold-600" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line/80 pt-6 text-[10.5px] text-ink-muted/75 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Athon Billing. A working demo, not a production clearinghouse.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/docs" className="transition-colors hover:text-ink">
              Documentation
            </Link>
            <span className="hidden h-3 w-px bg-line sm:block" />
            <span>Decision support only · Not for PHI</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
