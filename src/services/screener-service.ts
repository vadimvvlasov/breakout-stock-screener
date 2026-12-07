import type {
  Bar,
  CandidateDetail,
  CandidateListItem,
  CandidatePage,
  CandidateState,
  DataStatus,
  Overlays,
  RunSummary,
} from "@/lib/screener/types";

export const SORT_KEYS = [
  "score",
  "ticker",
  "distance_to_resistance",
  "base_weeks",
  "base_depth",
  "position",
  "dollar_volume_20d",
] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface CandidateQuery {
  state: Array<CandidateState>;
  q: string;
  sector: string;
  min_score: number;
  sort_by: SortKey;
  sort_order: "asc" | "desc";
  limit: number;
  cursor: string | null;
}

// The sole UI/backend boundary. Payloads remain in the ADR-016 snake_case shape.
export interface ScreenerService {
  getLatestRun(): Promise<RunSummary>;
  listCandidates(runId: string, query: CandidateQuery): Promise<CandidatePage>;
  getCandidate(runId: string, candidateId: string): Promise<CandidateDetail | null>;
  getOverlays(runId: string, candidateId: string): Promise<Overlays | null>;
  getBars(runId: string, instrumentId: string, timeframe: "1d" | "1w"): Promise<Array<Bar>>;
  getDataStatus(): Promise<DataStatus>;
}

export type { CandidateListItem };
