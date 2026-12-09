import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-ink shadow-[0_1px_1px_rgba(41,32,23,0.03)] transition-colors placeholder:text-ink-muted/60 hover:border-gold-300 focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-500/10 disabled:cursor-not-allowed disabled:bg-canvas-deep/50 disabled:opacity-60",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
