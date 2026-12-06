import type { ReactElement } from "react";
import { cn } from "@/lib/utils";
import type { CandidateState } from "@/lib/screener/types";
import { STATE_LABELS } from "./labels";

const STYLES: Record<CandidateState, { cls: string; icon: string }> = {
  "pre-breakout": { cls: "border-state-pre-breakout text-state-pre-breakout", icon: "◔" },
  "breakout-watch": { cls: "border-state-breakout-watch text-state-breakout-watch", icon: "◑" },
  "confirmed-breakout": {
    cls: "border-state-confirmed-breakout text-state-confirmed-breakout",
    icon: "●",
  },
  rejected: { cls: "border-state-rejected text-state-rejected", icon: "○" },
};

export function StateBadge({ state }: { state: CandidateState }): ReactElement {
  const s = STYLES[state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-sm border px-1.5 py-0.5 text-xs font-medium",
        s.cls,
      )}
    >
      <span aria-hidden="true">{s.icon}</span>
      {STATE_LABELS[state]}
    </span>
  );
}
