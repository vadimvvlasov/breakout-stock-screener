import type { CandidateDetail, CandidateState, CandidateSummary } from "@/lib/screener/types";

export interface ScanInfo {
  scanDate: string;
  universeSize: number;
  counts: Record<CandidateState, number>;
  dataSource: string;
}

// The only boundary between the UI and any backend. Every data call the app

// makes goes through an implementation of this interface.
export interface ScreenerService {
  getScanInfo(): Promise<ScanInfo>;
  listCandidates(): Promise<Array<CandidateSummary>>;
  getCandidate(ticker: string): Promise<CandidateDetail | null>;
}
