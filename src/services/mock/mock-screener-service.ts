import { analyzeStock } from "@/lib/screener/analyze";
import type {
  Bar,
  CandidateDetail,
  CandidateState,
  CandidateSummary,
  Provenance,
} from "@/lib/screener/types";
import type {
  CandidatePage,
  CandidateQuery,
  DataHealthReport,
  DataStatus,
  ScreenerService,
  SortKey,
} from "../screener-service";
import { SCAN_DATE, generateBenchmark, generateStock, mulberry32 } from "./generate";
import { BENCHMARK_TICKERS, MOCK_UNIVERSE } from "./universe";

interface MockOptions {
  // Artificial latency in ms, to mimic a network call.
  latencyMs?: number;
}

const wait = (ms: number): Promise<void> =>
  ms <= 0
    ? Promise.resolve()
    : new Promise((resolve) => {
        setTimeout(resolve, ms);
      });

const addDays = (iso: string, days: number): string => {
  const t = Date.UTC(
    Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10)),
  );
  return new Date(t + days * 86_400_000).toISOString().slice(0, 10);
};

// Splits each weekly bar into five sessions (Mon–Fri) and appends the sessions
// completed after the last full week, ending at the last daily close.
export function dailyFromWeekly(
  weekly: Array<Bar>,
  lastDailyClose: number,
  seed: number,
): Array<Bar> {
  const rand = mulberry32(seed);
  const out: Array<Bar> = [];
  for (const w of weekly) {
    let prev = w.open;
    for (let d = 0; d < 5; d++) {
      const close =
        d === 4
          ? w.close
          : w.open + ((w.close - w.open) * (d + 1)) / 5 + (rand() - 0.5) * (w.high - w.low) * 0.3;
      const c = Math.min(w.high, Math.max(w.low, close));
      out.push({
        date: addDays(w.date, d - 4),
        open: prev,
        high: d === 2 ? w.high : Math.max(prev, c) + (w.high - Math.max(prev, c)) * rand() * 0.5,
        low: d === 1 ? w.low : Math.min(prev, c) - (Math.min(prev, c) - w.low) * rand() * 0.5,
        close: c,
        volume: Math.round((w.volume / 5) * (0.8 + rand() * 0.4)),
      });
      prev = c;
    }
  }
  const last = weekly.at(-1);
  if (last !== undefined) {
    const mid = (last.close + lastDailyClose) / 2;
    const extra = [mid, lastDailyClose];
    let prev = last.close;
    extra.forEach((c, i) => {
      out.push({
        date: addDays(last.date, 3 + i),
        open: prev,
        high: Math.max(prev, c) * 1.004,
        low: Math.min(prev, c) * 0.996,
        close: c,
        volume: Math.round(last.volume / 5),
      });
      prev = c;
    });
  }
  return out;
}

const sortValue = (c: CandidateSummary, key: SortKey): number | string | null => {
  const a = c.analysis;
  switch (key) {
    case "score": {
      return a.state === "rejected" ? null : a.score.total;
    }
    case "ticker": {
      return c.info.ticker;
    }
    case "price": {
      return c.lastDailyClose;
    }
    case "dollarVolume": {
      return c.avgDollarVolume20d;
    }
    case "baseWeeks": {
      return a.base?.weeks ?? null;
    }
    case "position": {
      return a.position;
    }
    case "distance": {
      return a.distanceToResistancePct;
    }
    case "depth": {
      return a.base?.depthPct ?? null;
    }
    case "touches": {
      return a.base?.touches ?? null;
    }
  }
  return null;
};

// Unknown values always sort last, whatever the direction.
export function compareCandidates(
  x: CandidateSummary,
  y: CandidateSummary,
  key: SortKey,
  dir: "asc" | "desc",
): number {
  const a = sortValue(x, key);
  const b = sortValue(y, key);
  if (a === null || b === null) {
    if (a === b) {
      return x.info.ticker.localeCompare(y.info.ticker);
    }
    return a === null ? 1 : -1;
  }
  const sign = dir === "asc" ? 1 : -1;
  const diff = a < b ? -1 : a > b ? 1 : 0;
  return diff === 0 ? x.info.ticker.localeCompare(y.info.ticker) : diff * sign;
}

const toSummary = (d: CandidateDetail): CandidateSummary => ({
  info: d.info,
  lastDailyClose: d.lastDailyClose,
  lastDailyDate: d.lastDailyDate,
  avgDollarVolume20d: d.avgDollarVolume20d,
  analysis: d.analysis,
});

interface BenchmarkData {
  [ticker: string]: Array<number>;
}

export function createMockScreenerService(options: MockOptions = {}): ScreenerService {
  const latency = options.latencyMs ?? 0;
  let cache: Array<CandidateDetail> | null = null;
  let benchmarkCache: BenchmarkData = {};
  const provenance: Provenance = {
    provider: "Mock generator",
    snapshotId: `mock-${SCAN_DATE}`,
    asOf: addDays(SCAN_DATE, 4),
    adjustmentMode: "Split-adjusted",
    synthetic: true,
    pitStatus: "Synthetic universe — not point-in-time",
  };

  const build = (): Array<CandidateDetail> => {
    if (cache !== null) {
      return cache;
    }
    const benchmarks: Record<string, Array<number>> = {};
    BENCHMARK_TICKERS.forEach((t, i) => {
      benchmarks[t] = generateBenchmark(500 + i * 11, 100 + i * 10, 0.0012).map((b) => b.close);
    });
    benchmarkCache = benchmarks;
    cache = MOCK_UNIVERSE.map((stock) => {
      const { weekly, lastDailyClose } = generateStock(stock);
      const daily = dailyFromWeekly(weekly, lastDailyClose, stock.seed + 1);
      const last20 = daily.slice(-20);
      const avgDollarVolume20d =
        stock.profile === "illiquid"
          ? 3_000_000
          : last20.reduce((s, b) => s + b.volume * b.close, 0) / Math.max(last20.length, 1);
      const analysis = analyzeStock(
        { info: stock.info, weekly, lastDailyClose, avgDollarVolume20d },
        benchmarks,
      );
      const names = [
        "SPY",
        stock.info.sectorEtf,
        ...(stock.info.industryEtf === null ? [] : [stock.info.industryEtf]),
      ];
      const rsSeries: Record<string, Array<number>> = {};
      for (const n of names) {
        const series = benchmarks[n] ?? [];
        rsSeries[n] = weekly.map((b, i) => Math.log(b.close / (series[i] ?? b.close)));
      }
      return {
        info: stock.info,
        lastDailyClose,
        lastDailyDate: daily.at(-1)?.date ?? SCAN_DATE,
        avgDollarVolume20d,
        analysis,
        weekly,
        daily,
        rsSeries,
        provenance,
      };
    });
    return cache;
  };

  const status = (): DataStatus => {
    const all = build();
    const counts: Record<CandidateState, number> = {
      "pre-breakout": 0,
      "breakout-watch": 0,
      "confirmed-breakout": 0,
      rejected: 0,
    };
    for (const d of all) {
      counts[d.analysis.state] += 1;
    }
    return {
      ...provenance,
      universeSize: all.length,
      coverage: "complete",
      freshness: "fresh",
      counts,
    };
  };

  return {
    async getDataStatus(): Promise<DataStatus> {
      await wait(latency);
      return status();
    },
    async listCandidates(query: CandidateQuery): Promise<CandidatePage> {
      await wait(latency);
      const all = build().map((d) => toSummary(d));
      const term = query.search.trim().toLowerCase();
      const filtered = all.filter((c) => {
        if (
          term !== "" &&
          !c.info.ticker.toLowerCase().includes(term) &&
          !c.info.name.toLowerCase().includes(term)
        ) {
          return false;
        }
        if (query.states.length > 0 && !query.states.includes(c.analysis.state)) {
          return false;
        }
        if (query.sector !== "" && c.info.sector !== query.sector) {
          return false;
        }
        if (
          query.minScore > 0 &&
          (c.analysis.state === "rejected" || c.analysis.score.total < query.minScore)
        ) {
          return false;
        }
        return true;
      });
      const sorted = filtered.toSorted((a, b) => compareCandidates(a, b, query.sort, query.dir));
      const pageSize = Math.max(1, query.pageSize);
      const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
      const page = Math.min(Math.max(1, query.page), pageCount);
      return {
        items: sorted.slice((page - 1) * pageSize, page * pageSize),
        total: sorted.length,
        page,
        pageCount,
        sectors: [...new Set(all.map((c) => c.info.sector))].toSorted(),
      };
    },
    async getCandidate(ticker: string): Promise<CandidateDetail | null> {
      await wait(latency);
      return build().find((d) => d.info.ticker === ticker.toUpperCase()) ?? null;
    },
    async getDataHealth(): Promise<DataHealthReport> {
      await wait(latency);
      const s = status();
      const benchmarks = BENCHMARK_TICKERS.map((t) => ({
        ticker: t,
        weeks: benchmarkCache[t]?.length ?? 0,
        available: benchmarkCache[t] !== undefined,
      }));
      const unmapped = build().filter((d) => d.info.industryEtf === null && !d.info.isEtf).length;
      return {
        status: s,
        checks: [
          { label: "Latest ingestion", status: "ok", detail: `Completed for session ${s.asOf}.` },
          {
            label: "Universe coverage",
            status: "ok",
            detail: `${s.universeSize} of ${s.universeSize} symbols loaded.`,
          },
          { label: "Missing / stale bars", status: "ok", detail: "None detected." },
          {
            label: "Industry ETF mapping",
            status: unmapped > 0 ? "warning" : "ok",
            detail: `${unmapped} stocks have no industry ETF; compared to SPY and sector only.`,
          },
          {
            label: "Point-in-time universe",
            status: "error",
            detail:
              "Synthetic data; delisted companies are not modelled. Backtests would carry survivorship bias.",
          },
        ],
        benchmarks,
        limitations: [
          "All prices are generated; companies are fictional.",
          "No corporate actions or dividends are modelled.",
          "Sector/industry mapping is a fixed demo table.",
        ],
      };
    },
  };
}
