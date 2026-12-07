import { queryOptions } from "@tanstack/react-query";
import { createMockScreenerService } from "./mock/mock-screener-service";
import type { CandidateQuery, ScreenerService } from "./screener-service";

export type { CandidateQuery, ScreenerService, SortKey } from "./screener-service";
export { SORT_KEYS } from "./screener-service";

// Replace only this implementation when connecting the ADR-016 HTTP API.
export const screenerService: ScreenerService = createMockScreenerService();

export const latestRunQuery = queryOptions({
  queryKey: ["latest-run"],
  queryFn: () => screenerService.getLatestRun(),
});

export const dataStatusQuery = queryOptions({
  queryKey: ["data-status"],
  queryFn: () => screenerService.getDataStatus(),
});

function buildCandidatesQuery(runId: string, query: CandidateQuery) {
  return queryOptions({
    queryKey: ["candidates", runId, query],
    queryFn: () => screenerService.listCandidates(runId, query),
  });
}

function buildCandidateQuery(runId: string, candidateId: string) {
  return queryOptions({
    queryKey: ["candidate", runId, candidateId],
    queryFn: () => screenerService.getCandidate(runId, candidateId),
  });
}

function buildOverlaysQuery(runId: string, candidateId: string) {
  return queryOptions({
    queryKey: ["overlays", runId, candidateId],
    queryFn: () => screenerService.getOverlays(runId, candidateId),
  });
}

function buildBarsQuery(runId: string, instrumentId: string, timeframe: "1d" | "1w") {
  return queryOptions({
    queryKey: ["bars", runId, instrumentId, timeframe],
    queryFn: () => screenerService.getBars(runId, instrumentId, timeframe),
  });
}

export const candidatesQuery: (
  runId: string,
  query: CandidateQuery,
) => ReturnType<typeof buildCandidatesQuery> = buildCandidatesQuery;
export const candidateQuery: (
  runId: string,
  candidateId: string,
) => ReturnType<typeof buildCandidateQuery> = buildCandidateQuery;
export const overlaysQuery: (
  runId: string,
  candidateId: string,
) => ReturnType<typeof buildOverlaysQuery> = buildOverlaysQuery;
export const barsQuery: (
  runId: string,
  instrumentId: string,
  timeframe: "1d" | "1w",
) => ReturnType<typeof buildBarsQuery> = buildBarsQuery;
