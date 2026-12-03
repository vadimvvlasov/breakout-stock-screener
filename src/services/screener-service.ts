import type {
  CandidateDetail,
  CandidateState,
  CandidateSummary,
  Provenance,
} from "@/lib/screener/types";

export interface DataStatus extends Provenance {
  universeSize: number;
  coverage: "complete" | "partial";
  freshness: "fresh" | "stale";
  counts: Record<CandidateState, number>;
}

export const SORT_KEYS = [
  "score",
  "ticker",
  "price",
  "dollarVolume",
  "baseWeeks",
  "position",
  "distance",
  "depth",
  "touches",
] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface CandidateQuery {
  search: string;
  states: Array<CandidateState>;
  sector: string;
  minScore: number;
  sort: SortKey;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
}

export interface CandidatePage {
  items: Array<CandidateSummary>;
  total: number;
  page: number;
  pageCount: number;
  sectors: Array<string>;
}

export interface HealthCheck {
  label: string;
  status: "ok" | "warning" | "error";
  detail: string;
}

export interface DataHealthReport {
  status: DataStatus;
  checks: Array<HealthCheck>;
  benchmarks: Array<{ ticker: string; weeks: number; available: boolean }>;
  limitations: Array<string>;
}

// The only boundary between the UI and any backend. Every data call the app
// makes goes through an implementation of this interface; the UI never
// recomputes screening logic.
export interface ScreenerService {
  getDataStatus(): Promise<DataStatus>;
  listCandidates(query: CandidateQuery): Promise<CandidatePage>;
  getCandidate(ticker: string): Promise<CandidateDetail | null>;
  getDataHealth(): Promise<DataHealthReport>;
}
