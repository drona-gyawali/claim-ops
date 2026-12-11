import Link from "next/link";
import { BrandWordmark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/**
 * Linked wordmark for the public site. The dashboard renders the same
 * typographic lockup without the extra marketing chrome.
 */
export function Wordmark({
  className,
  tone = "ink",
}: {
  className?: string;
  tone?: "ink" | "light";
}) {
  return (
    <Link
      href="/"
      aria-label="Athon Billing — home"
      className={cn(
        "group inline-flex rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40",
        className,
      )}
    >
      <BrandWordmark tone={tone} />
    </Link>
  );
}
