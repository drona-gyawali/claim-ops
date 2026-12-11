"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Loader2, Menu, X } from "lucide-react";
import { Wordmark } from "@/components/marketing/wordmark";
import { PendingLinkContent } from "@/components/marketing/pending-link-content";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Product", href: "/#product" },
  { label: "Solutions", href: "/#solutions" },
  { label: "Resources", href: "/#resources" },
  { label: "Contact", href: "/#contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-teal-900 focus:px-4 focus:py-2.5 focus:text-[12px] focus:font-semibold focus:text-canvas focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-gold-300"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-50 border-b border-line/70 bg-canvas/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[74px] w-full max-w-[1320px] items-center justify-between gap-6 px-5 sm:px-6 lg:px-8">
        <Wordmark />

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="rounded-full px-3.5 py-2 text-[13px] font-medium text-ink-muted transition-colors hover:bg-canvas-deep/55 hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="group inline-flex h-10 items-center gap-2 rounded-full bg-teal-900 px-4 text-[12px] font-semibold text-canvas shadow-sm shadow-teal-950/15 transition-all hover:bg-teal-800 hover:shadow-md sm:px-5 sm:text-[12.5px]"
          >
            <PendingLinkContent
              pending={
                <>
                  <Loader2
                    aria-hidden
                    className="size-3.5 animate-spin text-gold-300"
                  />
                  <span aria-hidden className="sm:hidden">
                    Opening
                  </span>
                  <span aria-hidden className="hidden sm:inline">
                    Opening dashboard…
                  </span>
                  <span role="status" className="sr-only">
                    Opening the demo dashboard
                  </span>
                </>
              }
            >
              <span className="sm:hidden">Dashboard</span>
              <span className="hidden sm:inline">Open demo dashboard</span>
              <ArrowUpRight className="size-3.5 text-gold-300 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </PendingLinkContent>
          </Link>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex size-10 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-gold-300 hover:bg-gold-50/50 md:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <div
        id="site-mobile-nav"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "overflow-hidden border-t border-line/70 bg-canvas transition-[max-height] duration-300 ease-out md:hidden",
          open ? "max-h-96" : "max-h-0 border-t-0",
        )}
      >
        <nav aria-label="Mobile" className="space-y-1 px-5 py-4">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[14px] font-medium text-ink-muted transition-colors hover:bg-canvas-deep/50 hover:text-ink"
            >
              {link.label}
              <ArrowUpRight className="size-3.5 text-ink-muted/45" />
            </Link>
          ))}
          <Link
            href="/docs"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[14px] font-medium text-ink-muted transition-colors hover:bg-canvas-deep/50 hover:text-ink"
          >
            Documentation
            <ArrowUpRight className="size-3.5 text-ink-muted/45" />
          </Link>
          <div className="pt-2">
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex h-11 items-center justify-center gap-2 rounded-full bg-teal-900 text-[13px] font-semibold text-canvas"
            >
              Open demo dashboard
              <ArrowUpRight className="size-3.5 text-gold-300" />
            </Link>
          </div>
        </nav>
      </div>
    </header>
    </>
  );
}
