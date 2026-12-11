"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BellRing, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface TopBarProps {
  title: string;
  subtitle: string;
  alertCount?: number;
  onRestoreAlerts?: () => void;
}

export function TopBar({
  title,
  subtitle,
  alertCount = 0,
  onRestoreAlerts,
}: TopBarProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const isFetching = useIsFetching() > 0;
  const isAdmin = pathname.startsWith("/admin");

  return (
    <header className="sticky top-0 z-40 flex h-[76px] shrink-0 items-center justify-between gap-6 border-b border-line/70 bg-canvas/95 px-6 backdrop-blur lg:px-8">
      <div className="min-w-0">
        <h1 className="truncate font-display text-[21px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          {title}
        </h1>
        <p className="mt-0.5 truncate text-[11px] font-medium text-ink-muted">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        {alertCount > 0 && onRestoreAlerts && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={onRestoreAlerts}
                className="relative border-clay-200 bg-clay-50/60 text-clay-700 hover:border-clay-300 hover:bg-clay-50"
              >
                <BellRing />
                <span className="hidden md:inline">{alertCount} alerts</span>
                <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-clay-600 text-[9px] font-bold text-white ring-2 ring-canvas md:hidden">
                  {alertCount}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Show attention banner</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => queryClient.invalidateQueries()}
              className="text-ink-muted"
              aria-label="Refresh data"
            >
              <RefreshCw className={cn(isFetching && "animate-spin")} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Refresh data</TooltipContent>
        </Tooltip>

        <span className="mx-1 hidden h-5 w-px bg-line/80 sm:block" />

        {isAdmin ? (
          <Button asChild variant="secondary" size="sm">
            <Link href="/dashboard">
              <ArrowLeft />
              Dashboard
            </Link>
          </Button>
        ) : (
          <Button asChild size="sm" className="px-3">
            <Link href="/admin">
              <Plus />
              New claim
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}
