"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[13px] font-semibold tracking-[-0.005em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 active:translate-y-px [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-ink text-surface shadow-sm shadow-ink/15 hover:bg-stone-800 hover:shadow-md hover:shadow-ink/15",
        secondary:
          "border border-line bg-surface text-ink shadow-sm hover:border-gold-300 hover:bg-gold-50/60 hover:text-ink",
        outline:
          "border border-line bg-transparent text-ink-muted hover:border-gold-300 hover:bg-gold-50/50 hover:text-ink",
        ghost: "text-ink-muted hover:bg-canvas-deep/60 hover:text-ink",
        subtle: "bg-canvas-deep/70 text-ink hover:bg-canvas-deep",
        destructive:
          "bg-clay-600 text-white shadow-sm shadow-clay-600/20 hover:bg-clay-700",
        success:
          "bg-sage-600 text-white shadow-sm shadow-sage-600/20 hover:bg-sage-700",
        amber:
          "bg-gold-500 text-stone-950 shadow-sm shadow-gold-600/20 hover:bg-gold-400",
        link: "text-gold-700 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 [&_svg]:size-4",
        sm: "h-8 rounded-md px-2.5 text-xs [&_svg]:size-3.5",
        xs: "h-7 rounded-md px-2 text-[11px] [&_svg]:size-3",
        lg: "h-11 rounded-[10px] px-5 text-sm [&_svg]:size-4",
        icon: "h-9 w-9 [&_svg]:size-4",
        "icon-sm": "h-8 w-8 rounded-md [&_svg]:size-3.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, loading, children, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            {children}
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
