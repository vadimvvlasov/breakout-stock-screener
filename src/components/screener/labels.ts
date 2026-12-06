import type { CandidateState, EvidenceGroup, EvidenceStatus } from "@/lib/screener/types";

export const STATE_LABELS: Record<CandidateState, string> = {
  "pre-breakout": "Pre-breakout",
  "breakout-watch": "Breakout watch",
  "confirmed-breakout": "Confirmed breakout",
  rejected: "Rejected",
};

export const STATE_HINTS: Record<CandidateState, string> = {
  "pre-breakout": "Passed mandatory filters; price is still below resistance.",
  "breakout-watch": "Last daily close is above resistance; weekly confirmation pending.",
  "confirmed-breakout":
    "Weekly close ≥ resistance + 0.5 ATR on ≥ 1.5× average volume. Not a trade instruction.",
  rejected: "Did not pass one or more mandatory filters.",
};

export const EVIDENCE_LABELS: Record<EvidenceStatus, { label: string; icon: string; cls: string }> =
  {
    pass: { label: "Pass", icon: "✓", cls: "text-success" },
    fail: { label: "Fail", icon: "✕", cls: "text-destructive" },
    bonus: { label: "Bonus", icon: "+", cls: "text-primary" },
    unknown: { label: "Unknown", icon: "?", cls: "text-warning" },
    not_applicable: { label: "N/A", icon: "–", cls: "text-muted-foreground" },
  };

export const GROUP_LABELS: Record<EvidenceGroup, string> = {
  universe: "Universe & liquidity",
  data: "Data quality",
  trend: "Trend before base",
  base: "Base structure",
  rs: "Relative Strength",
  position: "Price position",
  volume: "Volume",
  volatility: "Volatility",
  corrections: "Market corrections",
};
