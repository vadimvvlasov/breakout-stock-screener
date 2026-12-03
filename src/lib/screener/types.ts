export interface Bar {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type Exchange = "NYSE" | "NASDAQ" | "AMEX";

export interface StockInfo {
  ticker: string;
  name: string;
  exchange: Exchange;
  sector: string;
  sectorEtf: string;
  industry: string;
  industryEtf: string | null;
  isEtf: boolean;
}

export interface StockMarketData {
  info: StockInfo;
  weekly: Array<Bar>;
  lastDailyClose: number;
  avgDollarVolume20d: number;
}

export type CandidateState = "pre-breakout" | "breakout-watch" | "confirmed-breakout" | "rejected";

export interface SwingPoint {
  index: number;
  price: number;
}

export interface BaseInfo {
  startIndex: number;
  weeks: number;
  highestHigh: number;
  lowestLow: number;
  depthPct: number;
  resistance: number;
  touches: number;
  swingLows: number;
  higherLowsRatio: number;
  lowsSlope: number;
}

export interface RelativeStrengthLine {
  benchmark: string;
  distanceFromHighPct: number;
  slope: number;
  passes: boolean;
}

export interface CorrectionCheck {
  benchmarkDropPct: number;
  stockDropPct: number;
  passes: boolean;
}

export interface ScoreBreakdown {
  relativeStrength: number;
  baseStructure: number;
  pricePosition: number;
  volume: number;
  volatility: number;
  correctionResilience: number;
  total: number;
}

export type EvidenceStatus = "pass" | "fail" | "bonus" | "unknown" | "not_applicable";
export type EvidenceGroup = "universe" | "trend" | "base" | "rs" | "position" | "volume" | "volatility" | "corrections" | "data";

export interface EvidenceItem {
  group: EvidenceGroup;
  label: string;
  status: EvidenceStatus;
  detail: string;
}

// A weekly swing point: `index` is the pivot week, `confirmedIndex` the week
// it became known to the algorithm (two weeks later).
export interface SwingOverlay {
  kind: "high" | "low";
  index: number;
  confirmedIndex: number;
  price: number;
}

export interface StockAnalysis {
  ticker: string;
  state: CandidateState;
  failedFilters: Array<string>;
  evidence: Array<EvidenceItem>;
  swings: Array<SwingOverlay>;
  base: BaseInfo | null;
  position: number | null;
  distanceToResistancePct: number | null;
  atrCompressionPct: number | null;
  weeklyAtr: number | null;
  relativeStrength: Array<RelativeStrengthLine>;
  industryCompared: boolean;
  correction: CorrectionCheck | null;
  score: ScoreBreakdown;
}

export interface CandidateSummary {
  info: StockInfo;
  lastDailyClose: number;
  lastDailyDate: string;
  avgDollarVolume20d: number;
  analysis: StockAnalysis;
}

export interface Provenance {
  provider: string;
  snapshotId: string;
  asOf: string;
  adjustmentMode: string;
  synthetic: boolean;
  pitStatus: string;
}

export interface CandidateDetail extends CandidateSummary {
  weekly: Array<Bar>;
  daily: Array<Bar>;
  provenance: Provenance;
  // log(Stock / ETF) per completed week, aligned with `weekly`.
  rsSeries: Record<string, Array<number>>;
}
