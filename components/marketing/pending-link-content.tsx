"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLinkStatus } from "next/link";

/**
 * Swap link content for a pending state, but only after a short delay so
 * instant, prefetched navigations don't flash a spinner.
 */
export function PendingLinkContent({
  children,
  pending,
  delay = 100,
}: {
  children: ReactNode;
  pending: ReactNode;
  delay?: number;
}) {
  const { pending: isPending } = useLinkStatus();
  const [showPending, setShowPending] = useState(false);

  useEffect(() => {
    if (!isPending) {
      setShowPending(false);
      return;
    }

    const timer = window.setTimeout(() => setShowPending(true), delay);
    return () => window.clearTimeout(timer);
  }, [delay, isPending]);

  return <>{showPending ? pending : children}</>;
}
