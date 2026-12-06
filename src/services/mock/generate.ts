import type { Bar, StockInfo } from "@/lib/screener/types";

export type Profile =
  | "pre-breakout"
  | "breakout-watch"
  | "confirmed"
  | "deep-base"
  | "no-uptrend"
  | "low-in-range"
  | "illiquid"
  | "etf";

export interface MockStock {
  info: StockInfo;
  profile: Profile;
  seed: number;
  price: number;
  baseWeeks: number;
  depth: number;
}

export const TOTAL_WEEKS = 110;
export const SCAN_DATE = "2026-11-27";

// Deterministic PRNG so the mock universe is identical on server and client.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d_2b_79_f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function weekDates(count: number, last = SCAN_DATE): Array<string> {
  const end = Date.UTC(
    Number(last.slice(0, 4)),
    Number(last.slice(5, 7)) - 1,
    Number(last.slice(8, 10)),
  );
  const out: Array<string> = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(new Date(end - i * 7 * 86_400_000).toISOString().slice(0, 10));
  }
  return out;
}

function toBars(
  closes: Array<number>,
  vols: Array<number>,
  rand: () => number,
  highCaps: Array<number | null>,
  spreads: Array<number> = [],
): Array<Bar> {
  const dates = weekDates(closes.length);
  return closes.map((close, i) => {
    const open = i === 0 ? close : (closes[i - 1] ?? close) * (1 + (rand() - 0.5) * 0.01);
    const spread = close * (0.012 + rand() * 0.012) * (spreads[i] ?? 1);
    let high = Math.max(open, close) + spread * rand();
    const cap = highCaps[i] ?? null;
    if (cap !== null) {
      high = cap;
    }
    const low = Math.min(open, close) - spread * rand();
    return {
      date: dates[i] ?? "",
      open,
      high: Math.max(high, open, close),
      low,
      close,
      volume: Math.round(vols[i] ?? 0),
    };
  });
}

// Benchmark ETF: gentle drift with a ~9% correction well before current bases.
export function generateBenchmark(seed: number, start: number, drift: number): Array<Bar> {
  const rand = mulberry32(seed);
  const closes: Array<number> = [];
  let p = start;
  for (let i = 0; i < TOTAL_WEEKS; i++) {
    let step = drift + (rand() - 0.5) * 0.012;
    if (i >= 34 && i < 40) {
      step = -0.016;
    }
    if (i >= 40 && i < 46) {
      step = 0.012;
    }
    p *= 1 + step;
    closes.push(p);
  }
  const vols = closes.map(() => 5e7 * (0.8 + rand() * 0.4));
  return toBars(
    closes,
    vols,
    rand,
    closes.map(() => null),
  );
}

export interface GeneratedStock {
  weekly: Array<Bar>;
  lastDailyClose: number;
}

export function generateStock(stock: MockStock): GeneratedStock {
  const rand = mulberry32(stock.seed);
  const R = stock.price;
  const L = stock.baseWeeks;
  const uptrendWeeks = 24;
  const flatWeeks = TOTAL_WEEKS - 1 - L - uptrendWeeks;
  const closes: Array<number> = [];
  const caps: Array<number | null> = [];
  const vols: Array<number> = [];
  const baseVol = (5 * (3e7 + rand() * 5e7)) / R;
  const spreads: Array<number> = [];
  const startPrice = R * 0.58;

  for (let i = 0; i < flatWeeks; i++) {
    const trend = stock.profile === "no-uptrend" ? R * (1.25 - (0.2 * i) / flatWeeks) : startPrice;
    closes.push(trend * (1 + Math.sin(i / 2.3) * 0.03 + (rand() - 0.5) * 0.02));
    caps.push(null);
    vols.push(baseVol * (0.8 + rand() * 0.4));
  }
  const upFrom = closes.at(-1) ?? startPrice;
  const upTo = R * 0.97;
  for (let i = 0; i < uptrendWeeks; i++) {
    const t = (i + 1) / uptrendWeeks;
    const level =
      stock.profile === "no-uptrend" ? upFrom * (1 - 0.15 * t) : upFrom + (upTo - upFrom) * t;
    closes.push(level * (1 + Math.sin(i * 1.3) * 0.04));
    caps.push(null);
    vols.push(baseVol * (1.2 + rand() * 0.5));
  }

  // Base: oscillation between rising lows and a flat resistance R.
  const period = 6 + Math.floor(rand() * 3);
  const phase = period * 0.4 - ((L - 1) % period);
  for (let i = 0; i < L; i++) {
    const t = i / (L - 1);
    const floor =
      stock.profile === "no-uptrend"
        ? R * (1 - stock.depth * 0.6)
        : R * (1 - stock.depth * (1 - 0.8 * t));
    const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + phase)) / period);
    const close = floor + (R * 0.985 - floor) * wave;
    closes.push(close);
    const nearTop = wave > 0.96;
    caps.push(nearTop ? R * (1 + (rand() - 0.5) * 0.004) : null);
    spreads.push(1.5 - 0.9 * t);
    const decline = 1 - 0.4 * t;
    vols.push(baseVol * decline * (wave > 0.5 ? 1.1 : 0.8) * (0.85 + rand() * 0.3));
  }

  let lastDailyClose: number;
  const last = closes.at(-1) ?? R;
  if (stock.profile === "confirmed") {
    closes.push(R * 1.06);
    caps.push(null);
    vols.push(baseVol * 2.6);
    lastDailyClose = R * 1.065;
  } else if (stock.profile === "breakout-watch") {
    closes.push(R * 0.99);
    caps.push(R * 0.998);
    vols.push(baseVol * 1.1);
    lastDailyClose = R * 1.012;
  } else if (stock.profile === "low-in-range") {
    const floor = R * (1 - stock.depth * 0.4);
    closes.push(floor);
    caps.push(null);
    vols.push(baseVol);
    lastDailyClose = floor * 0.99;
  } else {
    const c = Math.min(last * 1.01, R * 0.965);
    closes.push(c);
    caps.push(R * 0.975);
    vols.push(baseVol * 0.7);
    lastDailyClose = c * (1 + (rand() - 0.3) * 0.01);
  }

  return {
    weekly: toBars(closes, vols, rand, caps, [
      ...closes.slice(0, flatWeeks + uptrendWeeks).map(() => 1.5),
      ...spreads,
    ]),
    lastDailyClose,
  };
}
