import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { Bot, Sparkles, TriangleAlert } from "lucide-react";

interface AiProvenanceProps {
  cached: boolean;
  usedFallback: boolean;
  model: string;
  generatedAt: string;
  className?: string;
  compact?: boolean;
}

export function AiProvenance({
  cached,
  usedFallback,
  model,
  generatedAt,
  className,
  compact,
}: AiProvenanceProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {usedFallback ? (
        <Badge variant="gold" className="gap-1">
          <TriangleAlert className="size-2.5" />
          Rule-based
        </Badge>
      ) : cached ? (
        <Badge variant="neutral" className="gap-1">
          <Bot className="size-2.5" />
          Cached
        </Badge>
      ) : (
        <Badge variant="gold" className="gap-1">
          <Sparkles className="size-2.5" />
          AI generated
        </Badge>
      )}
      {!compact && (
        <span
          className="truncate text-[9.5px] text-ink-muted/70"
          title={`${model} · ${formatDateTime(generatedAt)}`}
        >
          {model} · {formatDateTime(generatedAt)}
        </span>
      )}
    </div>
  );
}
