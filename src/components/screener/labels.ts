import type { CandidateState, CheckStatus } from "@/lib/screener/types";

export const STATE_LABELS: Record<CandidateState, string> = {
  pre_breakout: "Pre-breakout",
  breakout_watch: "Breakout watch",
  confirmed_breakout: "Confirmed breakout",
  not_candidate: "Not a candidate",
};

export const STATE_HINTS: Record<CandidateState, string> = {
  pre_breakout: "Mandatory checks passed; price remains below resistance.",
  breakout_watch: "Price is above resistance; breakout confirmation remains pending.",
  confirmed_breakout: "The backend confirmed its breakout criteria. Not a trade instruction.",
  not_candidate: "One or more mandatory checks did not pass.",
};

export const CHECK_LABELS: Record<CheckStatus, { label: string; icon: string; cls: string }> = {
  passed: { label: "Passed", icon: "✓", cls: "text-success" },
  failed: { label: "Failed", icon: "✕", cls: "text-destructive" },
  unknown: { label: "Not evaluated", icon: "?", cls: "text-warning" },
  not_applicable: { label: "Not applicable", icon: "–", cls: "text-muted-foreground" },
};
