import { z } from "zod";
import type { CandidateState } from "@/lib/screener/types";
import type { CandidateQuery, SortKey } from "@/services";
import { SORT_KEYS } from "@/services";

export const viewSchema = z.object({
  state: z.string().optional(),
  q: z.string().optional(),
  sector: z.string().optional(),
  minScore: z.coerce.number().optional(),
  sort: z.string().optional(),
  dir: z.string().optional(),
  cursor: z.string().optional(),
  cursor_stack: z.array(z.string()).optional(),
  preset: z.string().optional(),
  density: z.string().optional(),
  hidden: z.string().optional(),
});
export type ScreenerView = z.infer<typeof viewSchema>;
export const STATES: Array<CandidateState> = [
  "pre_breakout",
  "breakout_watch",
  "confirmed_breakout",
  "not_candidate",
];
export const DEFAULT_STATES: Array<CandidateState> = ["pre_breakout", "breakout_watch"];
export const PRESETS = ["overview", "base"];

export function toCandidateQuery(view: ScreenerView): CandidateQuery {
  const selected = STATES.find((state) => state === view.state);
  const state =
    view.state === "all" ? [] : selected === undefined ? DEFAULT_STATES : [selected];
  const sortBy: SortKey = SORT_KEYS.find((key) => key === view.sort) ?? "score";
  return {
    q: view.q ?? "",
    state,
    sector: view.sector ?? "",
    min_score: Math.min(100, Math.max(0, view.minScore ?? 0)),
    sort_by: sortBy,
    sort_order: view.dir === "asc" ? "asc" : "desc",
    limit: 4,
    cursor: view.cursor ?? null,
  };
}
