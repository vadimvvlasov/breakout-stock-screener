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

export interface StockAnalysis {
  ticker: string;
  state: CandidateState;
  failedFilters: Array<string>;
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
  analysis: StockAnalysis;
}

export interface CandidateDetail extends CandidateSummary {
  weekly: Array<Bar>;
  benchmarkCloses: Record<string, Array<number>>;
}
