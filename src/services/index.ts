import { queryOptions } from "@tanstack/react-query";
import { createMockScreenerService } from "./mock/mock-screener-service";
import type { CandidateQuery, ScreenerService } from "./screener-service";

export type {
  CandidatePage,
  CandidateQuery,
  DataHealthReport,
  DataStatus,
  HealthCheck,
  ScreenerService,
  SortKey,
} from "./screener-service";
export { SORT_KEYS } from "./screener-service";

// Swap this for a real implementation once a backend exists.
export const screenerService: ScreenerService = createMockScreenerService();

export const dataStatusQuery = queryOptions({
  queryKey: ["data-status"],
  queryFn: () => screenerService.getDataStatus(),
});

export const dataHealthQuery = queryOptions({
  queryKey: ["data-health"],
  queryFn: () => screenerService.getDataHealth(),
});

function buildCandidatesQuery(query: CandidateQuery) {
  return queryOptions({
    queryKey: ["candidates", query],
    queryFn: () => screenerService.listCandidates(query),
  });
}

function buildCandidateQuery(ticker: string) {
  return queryOptions({
    queryKey: ["candidate", ticker],
    queryFn: () => screenerService.getCandidate(ticker),
  });
}

export const candidatesQuery: (query: CandidateQuery) => ReturnType<typeof buildCandidatesQuery> =
  buildCandidatesQuery;
export const candidateQuery: (ticker: string) => ReturnType<typeof buildCandidateQuery> =
  buildCandidateQuery;
