import { describe, expect, it } from "vitest";
import type { CandidateQuery } from "@/services/screener-service";
import { createMockScreenerService } from "@/services/mock/mock-screener-service";

const query: CandidateQuery = { search: "", states: [], sector: "", minScore: 0, sort: "score", dir: "desc", page: 1, pageSize: 100 };

describe("mock screener service", () => {
  const service = createMockScreenerService();

  it("produces every candidate state", async () => {
    const info = await service.getDataStatus();
    expect(info.counts["pre-breakout"]).toBeGreaterThan(0);
    expect(info.counts["breakout-watch"]).toBeGreaterThan(0);
    expect(info.counts["confirmed-breakout"]).toBeGreaterThan(0);
    expect(info.counts.rejected).toBeGreaterThan(0);
  });

  it("rejects ETFs and stocks at or under $5", async () => {
    const list = (await service.listCandidates(query)).items;
    for (const c of list) {
      if (c.info.isEtf || c.lastDailyClose <= 5) {
        expect(c.analysis.state).toBe("rejected");
      }
    }
  });

  it("lists candidates by score, highest first", async () => {
    const scores = (await service.listCandidates({ ...query, states: ["pre-breakout", "breakout-watch", "confirmed-breakout"] })).items.map((c) => c.analysis.score.total);
    expect(scores).toEqual(scores.toSorted((a, b) => b - a));
  });

  it("returns weekly bars for a ticker, case-insensitive, and null for unknown", async () => {
    const list = (await service.listCandidates(query)).items;
    const first = list[0];
    expect(first).toBeDefined();
    const detail = await service.getCandidate((first?.info.ticker ?? "").toLowerCase());
    expect(detail?.weekly.length).toBeGreaterThan(52);
    expect(await service.getCandidate("NOPE")).toBeNull();
  });

  it("is deterministic across instances", async () => {
    const a = (await createMockScreenerService().listCandidates(query)).items;
    const b = (await createMockScreenerService().listCandidates(query)).items;
    expect(a).toEqual(b);
  });
});
