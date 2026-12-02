import type { CandidateState } from "@/lib/screener/types";

export const STATE_LABELS: Record<CandidateState, string> = {
  "pre-breakout": "Pre-breakout",
  "breakout-watch": "Breakout watch",
  "confirmed-breakout": "Confirmed breakout",
  rejected: "Отклонена",
};

export const STATE_HINTS: Record<CandidateState, string> = {
  "pre-breakout": "База сформирована, цена ниже сопротивления",
  "breakout-watch": "Дневное закрытие выше сопротивления, ждём недельного подтверждения",
  "confirmed-breakout": "Недельное закрытие ≥ сопротивление + 0,5 ATR при объёме ≥ 1,5×",
  rejected: "Не прошла обязательные фильтры",
};

export const fmt = (v: number | null, digits = 1, suffix = ""): string =>
  v === null ? "—" : `${v.toFixed(digits)}${suffix}`;
