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
  page: z.coerce.number().optional(),
  preset: z.string().optional(),
  density: z.string().optional(),
  hidden: z.string().optional(),
});
export type ScreenerView = z.infer<typeof viewSchema>;
export const STATES: Array<CandidateState> = [
  "pre-breakout",
  "breakout-watch",
  "confirmed-breakout",
  "rejected",
];
export const PRESETS = ["overview", "base", "rs", "volume"];

export function toCandidateQuery(view: ScreenerView): CandidateQuery {
  const state = STATES.find((s) => s === view.state);
  const states =
    view.state === "all"
      ? []
      : state === undefined
        ? STATES.filter((s) => s !== "rejected")
        : [state];
  const sort: SortKey = SORT_KEYS.find((s) => s === view.sort) ?? "score";
  return {
    search: view.q ?? "",
    states,
    sector: view.sector ?? "",
    minScore: Math.min(100, Math.max(0, view.minScore ?? 0)),
    sort,
    dir: view.dir === "asc" ? "asc" : "desc",
    page: Math.max(1, Math.floor(view.page ?? 1)),
    pageSize: 10,
  };
}
