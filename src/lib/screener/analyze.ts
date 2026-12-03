import {
  averageTrueRange,
  clusterResistance,
  findSwings,
  higherLowsRatio,
  isResilient,
  linearSlope,
  rangePosition,
  simpleMovingAverage,
} from "./indicators";
import type {
  Bar,
  BaseInfo,
  CandidateState,
  CorrectionCheck,
  EvidenceGroup,
  EvidenceItem,
  EvidenceStatus,
  RelativeStrengthLine,
  ScoreBreakdown,
  StockAnalysis,
  StockMarketData,
} from "./types";

export const RULES = {
  minPrice: 5,
  minDollarVolume: 10_000_000,
  baseMinWeeks: 13,
  baseMaxWeeks: 52,
  baseMaxDepth: 0.25,
  minTouches: 2,
  minSwingLows: 3,
  minHigherLowsRatio: 0.6,
  minPosition: 0.75,
  rsMaxDistance: 0.1,
  rsBonusDistance: 0.05,
  correctionThreshold: 0.075,
  breakoutAtrMultiple: 0.5,
  breakoutVolumeMultiple: 1.5,
  atrCompressionBonus: 0.2,
} as const;

const mean = (xs: Array<number>): number => xs.reduce((s, v) => s + v, 0) / xs.length;
const avgVolume = (xs: Array<Bar>): number =>
  xs.length === 0 ? 0 : xs.reduce((s, b) => s + b.volume, 0) / xs.length;
const round = (v: number): number => Math.round(v * 10) / 10;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

// Longest window of 13–52 weeks ending at the last bar that satisfies the base rules.
export function detectBase(bars: Array<Bar>, atr: Array<number | null>): BaseInfo | null {
  const n = bars.length;
  const lastAtr = atr[n - 1] ?? null;
  if (lastAtr === null) {
    return null;
  }
  const swings = findSwings(bars);
  for (let weeks = Math.min(RULES.baseMaxWeeks, n - 1); weeks >= RULES.baseMinWeeks; weeks--) {
    const start = n - weeks;
    const window = bars.slice(start);
    const highestHigh = Math.max(...window.map((b) => b.high));
    const lowestLow = Math.min(...window.map((b) => b.low));
    const depth = (highestHigh - lowestLow) / highestHigh;
    if (depth > RULES.baseMaxDepth) {
      continue;
    }
    const highs = swings.highs.filter((s) => s.index >= start);
    const lows = swings.lows.filter((s) => s.index >= start);
    const resistance = clusterResistance(highs, lastAtr);
    if (resistance === null || resistance.touches < RULES.minTouches) {
      continue;
    }
    const ratio = higherLowsRatio(lows);
    const slope = linearSlope(lows.map((l) => l.price)) / lastAtr;
    if (lows.length < RULES.minSwingLows || ratio < RULES.minHigherLowsRatio || slope <= 0) {
      continue;
    }
    return {
      startIndex: start,
      weeks,
      highestHigh,
      lowestLow,
      depthPct: depth * 100,
      resistance: resistance.level,
      touches: resistance.touches,
      swingLows: lows.length,
      higherLowsRatio: ratio,
      lowsSlope: slope,
    };
  }
  return null;
}

// Prior uptrend: above a rising 30-week SMA with rising swing structure in the 13–26 weeks before the base.
export function hasPriorUptrend(bars: Array<Bar>, baseStart: number): boolean {
  const closes = bars.map((b) => b.close);
  const sma = simpleMovingAverage(closes, 30);
  const at = baseStart - 1;
  const smaNow = sma[at] ?? null;
  const smaBefore = sma[at - 4] ?? null;
  const close = closes[at];
  if (smaNow === null || smaBefore === null || close === undefined) {
    return false;
  }
  if (!(close > smaNow && smaNow > smaBefore)) {
    return false;
  }
  const from = Math.max(0, baseStart - 26);
  const swings = findSwings(bars.slice(from, baseStart + 2));
  const firstHigh = swings.highs[0];
  const lastHigh = swings.highs.at(-1);
  const firstLow = swings.lows[0];
  const lastLow = swings.lows.at(-1);
  const highsRise = firstHigh === undefined || lastHigh === undefined || lastHigh.price >= firstHigh.price;
  const lowsRise = firstLow === undefined || lastLow === undefined || lastLow.price >= firstLow.price;
  const startClose = closes[from] ?? close;
  return highsRise && lowsRise && close > startClose;
}

export function relativeStrengthLine(
  stock: Array<number>,
  benchmark: Array<number>,
  benchmarkName: string,
  baseStart: number,
): RelativeStrengthLine {
  const n = Math.min(stock.length, benchmark.length);
  const ratio: Array<number> = [];
  for (let i = 0; i < n; i++) {
    ratio.push(Math.log((stock[i] ?? 1) / (benchmark[i] ?? 1)));
  }
  const last52 = ratio.slice(-52);
  const max = Math.max(...last52);
  const current = ratio[n - 1] ?? 0;
  const distance = 1 - Math.exp(current - max);
  const slope = linearSlope(ratio.slice(baseStart));
  return {
    benchmark: benchmarkName,
    distanceFromHighPct: distance * 100,
    slope,
    passes: distance <= RULES.rsMaxDistance && slope >= 0,
  };
}

// Largest benchmark drawdown (≥7.5%) inside the window, compared with the stock on the same dates.
export function correctionCheck(
  stock: Array<number>,
  benchmark: Array<number>,
  from: number,
): CorrectionCheck | null {
  let peakIdx = from;
  let worst = { drop: 0, peak: from, trough: from };
  for (let i = from; i < benchmark.length; i++) {
    const v = benchmark[i] ?? 0;
    if (v > (benchmark[peakIdx] ?? 0)) {
      peakIdx = i;
    }
    const drop = 1 - v / (benchmark[peakIdx] ?? v);
    if (drop > worst.drop) {
      worst = { drop, peak: peakIdx, trough: i };
    }
  }
  if (worst.drop < RULES.correctionThreshold) {
    return null;
  }
  const stockDrop = Math.max(0, 1 - (stock[worst.trough] ?? 0) / (stock[worst.peak] ?? 1));
  return {
    benchmarkDropPct: worst.drop * 100,
    stockDropPct: stockDrop * 100,
    passes: isResilient(worst.drop * 100, stockDrop * 100),
  };
}

function atrCompression(bars: Array<Bar>, atr: Array<number | null>, base: BaseInfo): number | null {
  const pct: Array<number> = [];
  for (let i = base.startIndex; i < bars.length; i++) {
    const a = atr[i] ?? null;
    const b = bars[i];
    if (a !== null && b !== undefined) {
      pct.push(a / b.close);
    }
  }
  const third = Math.floor(pct.length / 3);
  if (third === 0) {
    return null;
  }
  const first = mean(pct.slice(0, third));
  const last = mean(pct.slice(-third));
  return (1 - last / first) * 100;
}

function volumeScore(bars: Array<Bar>, base: BaseInfo): number {
  const window = bars.slice(base.startIndex);
  const up = window.filter((b) => b.close >= b.open);
  const down = window.filter((b) => b.close < b.open);
  let score = 0;
  if (down.length > 0 && avgVolume(up) > avgVolume(down)) {
    score += 8;
  }
  const half = Math.floor(down.length / 2);
  if (half > 0 && avgVolume(down.slice(-half)) < avgVolume(down.slice(0, half))) {
    score += 7;
  }
  return score;
}

export interface ScoreInput {
  base: BaseInfo;
  position: number;
  distanceToResistancePct: number;
  relativeStrength: Array<RelativeStrengthLine>;
  atrCompressionPct: number | null;
  volume: number;
  correction: CorrectionCheck | null;
}

// 100-point rating: RS 30, base 25, position 15, volume 15, volatility 10, corrections 5.
export function scoreCandidate(input: ScoreInput): ScoreBreakdown {
  const rsParts = input.relativeStrength.map((line) => {
    if (!line.passes) {
      return 0;
    }
    const part: number = line.distanceFromHighPct <= RULES.rsBonusDistance * 100 ? 1 : 0.6;
    return part;
  });
  const relativeStrength =
    rsParts.length === 0 ? 0 : (rsParts.reduce((s, v) => s + v, 0) / rsParts.length) * 30;

  const touchPts = input.base.touches >= 3 ? 12 : 8;
  const lowsPts = input.base.higherLowsRatio * 8;
  const depthPts = clamp((25 - input.base.depthPct) / 15, 0, 1) * 5;
  const baseStructure = touchPts + lowsPts + depthPts;

  const posPts = clamp((input.position - 0.75) / 0.25, 0, 1) * 8;
  const d = input.distanceToResistancePct;
  const nearPts = d <= 5 ? 7 : d <= 10 ? 4 : 0;
  const pricePosition = posPts + nearPts;

  const volatility =
    input.atrCompressionPct === null
      ? 0
      : clamp(input.atrCompressionPct / (RULES.atrCompressionBonus * 100), 0, 1) * 10;

  const correctionResilience =
    input.correction === null
      ? 5
      : input.correction.passes
        ? clamp(
            5 * (1 - input.correction.stockDropPct / Math.max(input.correction.benchmarkDropPct, 1)) +
              2,
            0,
            5,
          )
        : 0;

  const parts = {
    relativeStrength: round(relativeStrength),
    baseStructure: round(baseStructure),
    pricePosition: round(pricePosition),
    volume: round(input.volume),
    volatility: round(volatility),
    correctionResilience: round(correctionResilience),
  };
  const total = round(Object.values(parts).reduce((s, v) => s + v, 0));
  return { ...parts, total };
}

export function classifyState(
  lastWeek: Bar,
  priorWeeks: Array<Bar>,
  lastDailyClose: number,
  resistance: number,
  weeklyAtr: number,
): CandidateState {
  const prev10 = priorWeeks.slice(-10);
  const avgVol = prev10.reduce((s, b) => s + b.volume, 0) / Math.max(prev10.length, 1);
  if (
    lastWeek.close >= resistance + RULES.breakoutAtrMultiple * weeklyAtr &&
    lastWeek.volume >= RULES.breakoutVolumeMultiple * avgVol
  ) {
    return "confirmed-breakout";
  }
  if (lastDailyClose > resistance) {
    return "breakout-watch";
  }
  return "pre-breakout";
}

const EMPTY_SCORE: ScoreBreakdown = {
  relativeStrength: 0,
  baseStructure: 0,
  pricePosition: 0,
  volume: 0,
  volatility: 0,
  correctionResilience: 0,
  total: 0,
};

// Runs mandatory filters and the rating. The base is built from completed weeks

const pct = (v: number, d = 1): string => `${v.toFixed(d)}%`;

// Runs mandatory filters, the rating and the evidence list. The base is built
// from completed weeks before the latest one; the latest week is checked for
// breakout confirmation.
export function analyzeStock(
  market: StockMarketData,
  benchmarks: Record<string, Array<number>>,
): StockAnalysis {
  const { info, weekly, lastDailyClose } = market;
  const failed: Array<string> = [];
  const evidence: Array<EvidenceItem> = [];
  const add = (
    group: EvidenceGroup,
    label: string,
    status: EvidenceStatus,
    detail: string,
  ): void => {
    evidence.push({ group, label, status, detail });
    if (status === "fail") {
      failed.push(label);
    }
  };
  const result: StockAnalysis = {
    ticker: info.ticker,
    state: "rejected",
    failedFilters: failed,
    evidence,
    base: null,
    swings: [],
    position: null,
    distanceToResistancePct: null,
    atrCompressionPct: null,
    weeklyAtr: null,
    relativeStrength: [],
    industryCompared: info.industryEtf !== null,
    correction: null,
    score: EMPTY_SCORE,
  };

  add("universe", "Common stock (not an ETF)", info.isEtf ? "fail" : "pass", info.isEtf ? "ETFs are excluded from the universe." : "Single stock.");
  add("universe", "Listed on NYSE or NASDAQ", info.exchange === "AMEX" ? "fail" : "pass", `Exchange: ${info.exchange}.`);
  add("universe", "Price above $5", lastDailyClose > RULES.minPrice ? "pass" : "fail", `Last daily close $${lastDailyClose.toFixed(2)}.`);
  add(
    "universe",
    "20-day avg Dollar Volume ≥ $10M",
    market.avgDollarVolume20d >= RULES.minDollarVolume ? "pass" : "fail",
    `$${(market.avgDollarVolume20d / 1e6).toFixed(1)}M per day.`,
  );
  if (weekly.length < 40) {
    add("data", "Sufficient weekly history", "fail", `${weekly.length} weeks available, 40 required.`);
  }
  if (failed.length > 0) {
    add("base", "Consolidation base found", "unknown", "Not evaluated: stock failed universe filters.");
    return result;
  }

  const lastWeek = weekly.at(-1);
  const prior = weekly.slice(0, -1);
  const atr = averageTrueRange(prior);
  const weeklyAtr = atr.at(-1) ?? null;
  result.weeklyAtr = weeklyAtr;
  const base = detectBase(prior, atr);
  if (base === null || lastWeek === undefined || weeklyAtr === null) {
    add(
      "base",
      "Consolidation base found",
      "fail",
      "No 13–52 week window with depth ≤ 25%, ≥ 2 resistance touches and ≥ 3 rising Swing Lows.",
    );
    return result;
  }
  result.base = base;
  const swings = findSwings(prior);
  result.swings = [
    ...swings.highs.filter((h) => h.index >= base.startIndex).map((h) => ({ kind: "high" as const, index: h.index, confirmedIndex: h.index + 2, price: h.price })),
    ...swings.lows.filter((h) => h.index >= base.startIndex).map((h) => ({ kind: "low" as const, index: h.index, confirmedIndex: h.index + 2, price: h.price })),
  ].toSorted((a, b) => a.index - b.index);

  const uptrend = hasPriorUptrend(prior, base.startIndex);
  add("trend", "Prior uptrend before base", uptrend ? "pass" : "fail", uptrend ? "Above a rising 30-week MA with rising swings." : "No rising 30-week MA / swing structure before the base.");
  add("base", "Base duration 13–52 weeks", "pass", `${base.weeks} weeks.`);
  add("base", "Depth ≤ 25%", "pass", `Depth ${pct(base.depthPct)}.`);
  add("base", "≥ 2 resistance touches", "pass", `${base.touches} touches within 1 weekly ATR.`);
  add("base", "3+ resistance touches", base.touches >= 3 ? "bonus" : "not_applicable", base.touches >= 3 ? "Adds to base quality." : "Only 2 touches; no bonus.");
  add("base", "Rising Swing Lows (≥ 60%)", "pass", `${base.swingLows} lows, ${Math.round(base.higherLowsRatio * 100)}% rising.`);

  const position = rangePosition(lastDailyClose, base.lowestLow, base.highestHigh);
  result.position = position;
  result.distanceToResistancePct = Math.max(0, (base.resistance / lastDailyClose - 1) * 100);
  add("position", "Price in upper quarter of base", position >= RULES.minPosition ? "pass" : "fail", `Position ${pct(position * 100, 0)} of range.`);
  add(
    "position",
    "Close to resistance (≤ 5%)",
    result.distanceToResistancePct <= 5 ? "bonus" : "not_applicable",
    `${pct(result.distanceToResistancePct)} below resistance.`,
  );

  const closes = prior.map((b) => b.close);
  const names = ["SPY", info.sectorEtf, ...(info.industryEtf === null ? [] : [info.industryEtf])];
  for (const name of names) {
    const series = benchmarks[name];
    if (series === undefined) {
      add("rs", `Relative strength vs ${name}`, "unknown", "Benchmark data unavailable.");
      continue;
    }
    const line = relativeStrengthLine(closes, series.slice(0, closes.length), name, base.startIndex);
    result.relativeStrength.push(line);
    add(
      "rs",
      `RS line vs ${name} within 10% of 52-week high, slope ≥ 0`,
      line.passes ? "pass" : "fail",
      `${pct(line.distanceFromHighPct)} from high, slope ${line.slope >= 0 ? "rising" : "falling"}.`,
    );
  }
  if (info.industryEtf === null) {
    add("rs", "Relative strength vs industry ETF", "not_applicable", "No industry ETF mapped; not penalized.");
  }

  const spy = benchmarks["SPY"];
  if (spy !== undefined) {
    result.correction = correctionCheck(closes, spy.slice(0, closes.length), base.startIndex);
  }
  if (result.correction === null) {
    add("corrections", "Resilience during SPY correction", "not_applicable", "No SPY correction of 7.5%+ during the base.");
  } else {
    add(
      "corrections",
      "Resilience during SPY correction",
      result.correction.passes ? "pass" : "fail",
      `SPY −${pct(result.correction.benchmarkDropPct)}, stock −${pct(result.correction.stockDropPct)} (limit 80% of SPY drop).`,
    );
  }

  result.atrCompressionPct = atrCompression(prior, atr, base);
  const comp = result.atrCompressionPct;
  add(
    "volatility",
    "ATR% compression ≥ 20%",
    comp === null ? "unknown" : comp >= 20 ? "bonus" : "not_applicable",
    comp === null ? "Base too short to compare thirds." : `Last third vs first third: ${comp >= 0 ? "−" : "+"}${pct(Math.abs(comp))}.`,
  );
  const volume = volumeScore(prior, base);
  add("volume", "Up-week volume above down-week volume", volume >= 8 ? "bonus" : "not_applicable", "Optional rating feature.");
  add("volume", "Declining volume on pullbacks", volume === 7 || volume === 15 ? "bonus" : "not_applicable", "Optional rating feature.");

  result.score = scoreCandidate({
    base,
    position,
    distanceToResistancePct: result.distanceToResistancePct,
    relativeStrength: result.relativeStrength,
    atrCompressionPct: result.atrCompressionPct,
    volume,
    correction: result.correction,
  });

  if (failed.length === 0) {
    result.state = classifyState(lastWeek, prior, lastDailyClose, base.resistance, weeklyAtr);
  }
  return result;
}
