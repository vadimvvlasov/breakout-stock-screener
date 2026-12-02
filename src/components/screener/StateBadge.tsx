import type { ReactElement } from "react";
import { cn } from "@/lib/utils";
import type { CandidateState } from "@/lib/screener/types";
import { STATE_LABELS } from "./labels";

const STYLES: Record<CandidateState, string> = {
  "pre-breakout": "border-primary/40 bg-primary/10 text-primary",
  "breakout-watch": "border-info/40 bg-info/10 text-info",
  "confirmed-breakout": "border-success/40 bg-success/10 text-success",
  rejected: "border-border bg-muted text-muted-foreground",
};

export function StateBadge({ state }: { state: CandidateState }): ReactElement {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-xs",
        STYLES[state],
      )}
    >
      {STATE_LABELS[state]}
    </span>
  );
}
