"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: true,
          },
          mutations: {
            retry: 0,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={260} skipDelayDuration={120}>
        {children}
        <Toaster
          position="bottom-right"
          richColors
          closeButton
          toastOptions={{
            classNames: {
              toast:
                "!rounded-xl !border-line !bg-surface !text-ink !shadow-[0_18px_40px_-18px_rgba(41,32,23,0.3)]",
              title: "!text-[13px] !font-semibold",
              description: "!text-[12px] !text-ink-muted",
              actionButton: "!bg-gold-600 !text-white",
            },
          }}
        />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
