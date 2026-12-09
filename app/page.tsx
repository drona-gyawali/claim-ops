import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardScreen } from "@/components/dashboard/dashboard-screen";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";

export default function HomePage() {
  return (
    <AppShell page="dashboard">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardScreen />
      </Suspense>
    </AppShell>
  );
}
