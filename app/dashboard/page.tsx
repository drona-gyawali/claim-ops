import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardScreen } from "@/components/dashboard/dashboard-screen";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export const metadata: Metadata = {
  title: "Claims dashboard : Athon Billing",
  description:
    "Deadline-ranked claims queue, denial resolution, appeals, and payment reconciliation for Texas behavioral health billing teams.",
};

export default function DashboardPage() {
  return (
    <AppShell page="dashboard">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardScreen />
      </Suspense>
    </AppShell>
  );
}
