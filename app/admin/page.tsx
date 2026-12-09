import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AdminScreen } from "@/components/admin/admin-screen";

export const metadata: Metadata = {
  title: "Admin console — Athon Billing",
  description:
    "Create claims, record payer decisions, and run simulated ERA 835 status checks.",
};

export default function AdminPage() {
  return (
    <AppShell page="admin">
      <AdminScreen />
    </AppShell>
  );
}
