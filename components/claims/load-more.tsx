"use client";

import { Check, ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LoadMoreProps {
  loaded: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
}

export function LoadMore({
  loaded,
  total,
  hasMore,
  loading,
  onLoadMore,
}: LoadMoreProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line/70 bg-canvas/35 px-5 py-3">
      <p className="text-[10.5px] tabular-nums text-ink-muted">
        <span className="font-semibold text-ink">{loaded}</span> of {total} claims
      </p>
      {hasMore ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onLoadMore}
          disabled={loading}
          className="bg-surface"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" />
              Loading
            </>
          ) : (
            <>
              <ChevronDown />
              Load more
            </>
          )}
        </Button>
      ) : (
        <p className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-ink-muted/60">
          <Check className="size-3 text-sage-600" />
          All loaded
        </p>
      )}
    </div>
  );
}
