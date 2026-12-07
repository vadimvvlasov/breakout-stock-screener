import { z } from "zod";
import barsFixture from "./fixtures/bars.json";
import detailsFixture from "./fixtures/candidate-details.json";
import candidatesFixture from "./fixtures/candidates.json";
import statusFixture from "./fixtures/data-status.json";
import overlaysFixture from "./fixtures/overlays.json";
import runFixture from "./fixtures/run.json";
import {
  barSchema,
  candidateDetailSchema,
  candidateListItemSchema,
  dataStatusSchema,
  overlaysSchema,
  runSummarySchema,
} from "@/lib/screener/types";
import type { CandidateListItem } from "@/lib/screener/types";
import type { CandidateQuery, ScreenerService, SortKey } from "../screener-service";

const run = runSummarySchema.parse(runFixture);
const summaries = z.array(candidateListItemSchema).parse(candidatesFixture);
const details = z.record(z.string(), candidateDetailSchema).parse(detailsFixture);
const overlays = z.record(z.string(), overlaysSchema).parse(overlaysFixture);
const bars = z
  .record(
    z.string(),
    z.object({ snapshot_id: z.string(), "1w": z.array(barSchema), "1d": z.array(barSchema) }),
  )
  .parse(barsFixture);
const dataStatus = dataStatusSchema.parse(statusFixture);

interface MockOptions {
  latencyMs?: number;
}

const wait = (ms: number): Promise<void> =>
  ms <= 0
    ? Promise.resolve()
    : new Promise((resolve) => {
        setTimeout(resolve, ms);
      });

function sortValue(item: CandidateListItem, key: SortKey): number | string | null {
  switch (key) {
    case "score": {
      return item.score_total;
    }
    case "ticker": {
      return item.ticker;
    }
    case "distance_to_resistance": {
      return item.distance_to_resistance;
    }
    case "base_weeks": {
      return item.base_weeks;
    }
    case "base_depth": {
      return item.base_depth;
    }
    case "position": {
      return item.position;
    }
    case "dollar_volume_20d": {
      return item.dollar_volume_20d;
    }
  }
}

export function compareCandidates(
  left: CandidateListItem,
  right: CandidateListItem,
  key: SortKey,
  order: "asc" | "desc",
): number {
  const a = sortValue(left, key);
  const b = sortValue(right, key);
  if (a === null || b === null) {
    if (a === b) {
      return left.instrument_id.localeCompare(right.instrument_id);
    }
    return a === null ? 1 : -1;
  }
  const direction = order === "asc" ? 1 : -1;
  const difference = a < b ? -1 : a > b ? 1 : 0;
  return difference === 0
    ? left.instrument_id.localeCompare(right.instrument_id)
    : difference * direction;
}

export function createMockScreenerService(options: MockOptions = {}): ScreenerService {
  const latency = options.latencyMs ?? 0;
  return {
    async getLatestRun() {
      await wait(latency);
      return run;
    },
    async listCandidates(_runId: string, query: CandidateQuery) {
      await wait(latency);
      const term = query.q.trim().toLowerCase();
      const filtered = summaries.filter((item) => {
        if (query.state.length > 0 && !query.state.includes(item.state)) {
          return false;
        }
        if (
          term !== "" &&
          !item.ticker.toLowerCase().startsWith(term) &&
          !item.name.toLowerCase().startsWith(term)
        ) {
          return false;
        }
        if (query.sector !== "" && item.sector !== query.sector) {
          return false;
        }
        if (
          query.min_score > 0 &&
          (item.score_total === null || item.score_total < query.min_score)
        ) {
          return false;
        }
        return true;
      });
      const sorted = filtered.toSorted((a, b) =>
        compareCandidates(a, b, query.sort_by, query.sort_order),
      );
      const parsedCursor = query.cursor === null ? 0 : Number.parseInt(query.cursor, 10);
      const start = Number.isFinite(parsedCursor) ? Math.max(0, parsedCursor) : 0;
      const limit = Math.max(1, Math.floor(query.limit));
      const items = sorted.slice(start, start + limit);
      const end = start + items.length;
      const hasMore = end < sorted.length;
      return {
        items,
        page: { limit, next_cursor: hasMore ? String(end) : null, has_more: hasMore },
      };
    },
    async getCandidate(_runId: string, candidateId: string) {
      await wait(latency);
      return (
        details[candidateId] ??
        Object.values(details).find(
          (item) => item.instrument_id === candidateId.toUpperCase(),
        ) ??
        null
      );
    },
    async getOverlays(_runId: string, candidateId: string) {
      await wait(latency);
      return overlays[candidateId] ?? null;
    },
    async getBars(_runId: string, instrumentId: string, timeframe: "1d" | "1w") {
      await wait(latency);
      return bars[instrumentId.toUpperCase()]?.[timeframe] ?? [];
    },
    async getDataStatus() {
      await wait(latency);
      return dataStatus;
    },
  };
}
