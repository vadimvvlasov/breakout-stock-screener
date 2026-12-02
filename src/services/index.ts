import { queryOptions } from "@tanstack/react-query";
import { createMockScreenerService } from "./mock/mock-screener-service";
import type { ScreenerService } from "./screener-service";

export type { ScanInfo, ScreenerService } from "./screener-service";

// Swap this for a real implementation once a backend exists.
export const screenerService: ScreenerService = createMockScreenerService();

export const scanInfoQuery = queryOptions({
  queryKey: ["scan-info"],
  queryFn: () => screenerService.getScanInfo(),
});

export const candidatesQuery = queryOptions({
  queryKey: ["candidates"],
  queryFn: () => screenerService.listCandidates(),
});

export function candidateQuery(ticker: string) {
  return queryOptions({
    queryKey: ["candidate", ticker],
    queryFn: () => screenerService.getCandidate(ticker),
  });
}
