import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Athon Billing : Make every claim count",
  description:
    "Claims operations and payment reconciliation for Texas community behavioral health organizations. Manage claims, understand denials, prepare appeals, and reconcile payments in one workspace.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-canvas font-sans text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
