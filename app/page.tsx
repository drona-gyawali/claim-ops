import { SiteHeader } from "@/components/marketing/site-header";
import { Hero } from "@/components/marketing/hero";
import { WorkflowShowcase } from "@/components/marketing/workflow-showcase";
import { Principles } from "@/components/marketing/principles";
import { DemoSection } from "@/components/marketing/demo-section";
import { PayerScenarios } from "@/components/marketing/payer-scenarios";
import { ResourcesSection } from "@/components/marketing/resources-section";
import { FinalCta } from "@/components/marketing/final-cta";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <WorkflowShowcase />
        <Principles />
        <DemoSection />
        <PayerScenarios />
        <ResourcesSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
