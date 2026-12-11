"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { TopBar } from "@/components/layout/top-bar";
import { HelpDialog } from "@/components/layout/help-dialog";
import { NotificationBar } from "@/components/dashboard/notification-bar";
import { useDashboard } from "@/hooks/use-dashboard";
import { useUrgencyFeed } from "@/hooks/use-claims";
import type { Urgency } from "@/lib/types";

const DISMISS_KEY = "athon.alerts.dismissed";

interface AppShellProps {
  page: "dashboard" | "admin";
  children: React.ReactNode;
}

export function AppShell({ page, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [helpOpen, setHelpOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  const dashboard = useDashboard();
  const summary = dashboard.data;

  const urgentTotal = summary?.urgentToday ?? 0;
  const expiredTotal = summary?.expired ?? 0;
  const totalAttention = urgentTotal + expiredTotal;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (!typing && event.key === "?") {
        event.preventDefault();
        setHelpOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showNotifications =
    pathname === "/dashboard" &&
    page === "dashboard" &&
    mounted &&
    !dismissed &&
    Boolean(summary) &&
    totalAttention > 0;

  const urgentFeed = useUrgencyFeed("RED", 3, showNotifications);
  const expiredFeed = useUrgencyFeed("EXPIRED", 2, showNotifications);

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore.
    }
  };

  const restore = () => {
    setDismissed(false);
    try {
      sessionStorage.removeItem(DISMISS_KEY);
    } catch {
      // Ignore.
    }
  };

  const openClaim = (id: string) => {
    if (pathname === "/dashboard") {
      const params = new URLSearchParams(window.location.search);
      params.set("claim", id);
      router.push(`/dashboard?${params.toString()}`, { scroll: false });
    } else {
      router.push(`/dashboard?claim=${id}`);
    }
  };

  const viewAll = (urgency: Urgency) => {
    const params = new URLSearchParams();
    params.set("urgency", urgency);
    router.push(`/dashboard?${params.toString()}`);
  };

  const title = page === "dashboard" ? "Claims" : "Admin";
  const subtitle =
    page === "dashboard"
      ? summary
        ? `${summary.totalClaims} claims · ${urgentTotal} need action today`
        : "Loading your claim queue"
      : "Work the queue, add claims, and reconcile payer decisions.";

  return (
    <div className="flex min-h-dvh flex-col bg-canvas ambient-canvas font-sans">
      <div className="flex flex-1">
        <Sidebar
          attention={{ urgent: urgentTotal, expired: expiredTotal }}
          onHelp={() => setHelpOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            title={title}
            subtitle={subtitle}
            alertCount={totalAttention}
            onRestoreAlerts={dismissed ? restore : undefined}
          />

          {showNotifications && (
            <NotificationBar
              urgentClaims={urgentFeed.data?.claims ?? []}
              expiredClaims={expiredFeed.data?.claims ?? []}
              urgentTotal={urgentTotal}
              expiredTotal={expiredTotal}
              loading={urgentFeed.isLoading || expiredFeed.isLoading}
              onDismiss={dismiss}
              onClaimClick={openClaim}
              onViewAll={viewAll}
            />
          )}

          <main className="flex-1">{children}</main>
        </div>
      </div>

      <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
