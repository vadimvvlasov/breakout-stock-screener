import { analyzeStock } from "@/lib/screener/analyze";
import type { CandidateDetail, CandidateState, CandidateSummary } from "@/lib/screener/types";
import type { ScanInfo, ScreenerService } from "../screener-service";
import { SCAN_DATE, generateBenchmark, generateStock } from "./generate";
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

const toSummary = (d: CandidateDetail): CandidateSummary => ({
  info: d.info,
  lastDailyClose: d.lastDailyClose,
  analysis: d.analysis,
});

export function createMockScreenerService(options: MockOptions = {}): ScreenerService {
  const latency = options.latencyMs ?? 0;
  let cache: Array<CandidateDetail> | null = null;

  const build = (): Array<CandidateDetail> => {
    if (cache !== null) {
      return cache;
    }
    const benchmarks: Record<string, Array<number>> = {};
    BENCHMARK_TICKERS.forEach((t, i) => {
      benchmarks[t] = generateBenchmark(500 + i * 11, 100 + i * 10, 0.0012).map((b) => b.close);
    });
    cache = MOCK_UNIVERSE.map((stock) => {
      const { weekly, lastDailyClose } = generateStock(stock);
      const recentVolume = weekly.slice(-4).reduce((s, b) => s + b.volume, 0) / 20;
      const avgDollarVolume20d =
        stock.profile === "illiquid" ? 3_000_000 : recentVolume * lastDailyClose;
      const analysis = analyzeStock(
        { info: stock.info, weekly, lastDailyClose, avgDollarVolume20d },
        benchmarks,
      );
      const names = ["SPY", stock.info.sectorEtf, ...(stock.info.industryEtf === null ? [] : [stock.info.industryEtf])];
      const benchmarkCloses: Record<string, Array<number>> = {};
      for (const n of names) {
        benchmarkCloses[n] = benchmarks[n] ?? [];
      }
      return { info: stock.info, lastDailyClose, analysis, weekly, benchmarkCloses };
    });
    return cache;
  };


  return {
    async getScanInfo(): Promise<ScanInfo> {
      await wait(latency);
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
      return { scanDate: SCAN_DATE, universeSize: all.length, counts, dataSource: "Демо-данные (mock)" };
    },
    async listCandidates(): Promise<Array<CandidateSummary>> {
      await wait(latency);
      return build()
        .map((d) => toSummary(d))
        .toSorted((a, b) => b.analysis.score.total - a.analysis.score.total);
    },
    async getCandidate(ticker: string): Promise<CandidateDetail | null> {
      await wait(latency);
      return build().find((d) => d.info.ticker === ticker.toUpperCase()) ?? null;
    },
  };
}
