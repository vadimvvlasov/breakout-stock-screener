import type { Bar, SwingPoint } from "./types";

// Wilder ATR; entries before the first full period are null.
export function averageTrueRange(bars: Array<Bar>, period = 14): Array<number | null> {
  const result: Array<number | null> = [];
  let prev: number | null = null;
  bars.forEach((bar, i) => {
    const prevClose = i > 0 ? (bars[i - 1]?.close ?? bar.close) : bar.close;
    const tr = Math.max(
      bar.high - bar.low,
      Math.abs(bar.high - prevClose),
      Math.abs(bar.low - prevClose),
    );
    if (i < period - 1) {
      result.push(null);
      return;
    }
    if (prev === null) {
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) {
        const b = bars[j];
        const pc = j > 0 ? (bars[j - 1]?.close ?? 0) : (b?.close ?? 0);
        if (b !== undefined) {
          sum += Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));
        }
      }
      prev = sum / period;
    } else {
      prev = (prev * (period - 1) + tr) / period;
    }
    result.push(prev);
  });
  return result;
}

export function simpleMovingAverage(values: Array<number>, period: number): Array<number | null> {
  return values.map((_, i) => {
    if (i < period - 1) {
      return null;
    }
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sum += values[j] ?? 0;
    }
    return sum / period;
  });
}

// Swing high/low: strictly above/below the `side` bars on each side.

// A point at index i is only known once bar i + side has closed, so the

// last `side` bars never produce swings.
export interface Swings {
  highs: Array<SwingPoint>;
  lows: Array<SwingPoint>;
}

export function findSwings(bars: Array<Bar>, side = 2): Swings {
  const highs: Array<SwingPoint> = [];
  const lows: Array<SwingPoint> = [];
  for (let i = side; i < bars.length - side; i++) {
    const center = bars[i];
    if (center === undefined) {
      continue;
    }
    let isHigh = true;
    let isLow = true;
    for (let k = 1; k <= side; k++) {
      const before = bars[i - k];
      const after = bars[i + k];
      if (before === undefined || after === undefined) {
        isHigh = false;
        isLow = false;
        break;
      }
      if (!(center.high > before.high && center.high > after.high)) {
        isHigh = false;
      }
      if (!(center.low < before.low && center.low < after.low)) {
        isLow = false;
      }
    }
    if (isHigh) {
      highs.push({ index: i, price: center.high });
    }
    if (isLow) {
      lows.push({ index: i, price: center.low });
    }
  }
  return { highs, lows };
}

export function median(values: Array<number>): number {
  if (values.length === 0) {
    return Number.NaN;
  }
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid] ?? Number.NaN;
  }
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

// Least-squares slope of values against their index.
export function linearSlope(values: Array<number>): number {
  const n = values.length;
  if (n < 2) {
    return 0;
  }
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((v, i) => {
    num += (i - meanX) * (v - meanY);
    den += (i - meanX) ** 2;
  });
  return den === 0 ? 0 : num / den;
}

// Groups swing highs lying within `tolerance` of each other and returns the

// group with most touches (ties: the higher level). Level = group median.
export function clusterResistance(
  highs: Array<SwingPoint>,
  tolerance: number,
): { level: number; touches: number } | null {
  let best: { level: number; touches: number } | null = null;
  for (const anchor of highs) {
    const group = highs.filter((h) => Math.abs(h.price - anchor.price) <= tolerance);
    const level = median(group.map((h) => h.price));
    if (
      best === null ||
      group.length > best.touches ||
      (group.length === best.touches && level > best.level)
    ) {
      best = { level, touches: group.length };
    }
  }
  return best;
}

// Share of consecutive swing-low changes that are rises.
export function higherLowsRatio(lows: Array<SwingPoint>): number {
  if (lows.length < 2) {
    return 0;
  }
  let rises = 0;
  for (let i = 1; i < lows.length; i++) {
    if ((lows[i]?.price ?? 0) > (lows[i - 1]?.price ?? 0)) {
      rises++;
    }
  }
  return rises / (lows.length - 1);
}

// Position of the close inside the range: 0 at the low, 1 at the high.
export function rangePosition(close: number, low: number, high: number): number {
  if (high <= low) {
    return 0;
  }
  return (close - low) / (high - low);
}

// Stock must fall no more than 80% of the benchmark's drop (10% → 8%, 15% → 12%).
export function isResilient(benchmarkDropPct: number, stockDropPct: number): boolean {
  return stockDropPct <= benchmarkDropPct * 0.8;
}
