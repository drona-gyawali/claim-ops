import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-5 transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-gold-200/80 bg-gold-50 text-gold-800",
        secondary: "border-transparent bg-canvas-deep/70 text-ink-muted",
        outline: "border-line bg-surface text-ink-muted",
        gold: "border-gold-200/80 bg-gold-50 text-gold-800",
        sage: "border-sage-200/80 bg-sage-50 text-sage-700",
        clay: "border-clay-200/80 bg-clay-50 text-clay-700",
        neutral: "border-line bg-canvas-deep/60 text-ink-muted",
        dark: "border-transparent bg-ink text-surface",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
