import { describe, expect, it } from "vitest";
import { createMockScreenerService } from "@/services/mock/mock-screener-service";

describe("mock screener service", () => {
  const service = createMockScreenerService();

  it("produces every candidate state", async () => {
    const info = await service.getScanInfo();
    expect(info.counts["pre-breakout"]).toBeGreaterThan(0);
    expect(info.counts["breakout-watch"]).toBeGreaterThan(0);
    expect(info.counts["confirmed-breakout"]).toBeGreaterThan(0);
    expect(info.counts.rejected).toBeGreaterThan(0);
  });

  it("rejects ETFs and stocks at or under $5", async () => {
    const list = await service.listCandidates();
    for (const c of list) {
      if (c.info.isEtf || c.lastDailyClose <= 5) {
        expect(c.analysis.state).toBe("rejected");
      }
    }
  });

  it("lists candidates by score, highest first", async () => {
    const scores = (await service.listCandidates()).map((c) => c.analysis.score.total);
    expect(scores).toEqual(scores.toSorted((a, b) => b - a));
  });

  it("returns weekly bars for a ticker, case-insensitive, and null for unknown", async () => {
    const list = await service.listCandidates();
    const first = list[0];
    expect(first).toBeDefined();
    const detail = await service.getCandidate((first?.info.ticker ?? "").toLowerCase());
    expect(detail?.weekly.length).toBeGreaterThan(52);
    expect(await service.getCandidate("NOPE")).toBeNull();
  });

  it("is deterministic across instances", async () => {
    const a = await createMockScreenerService().listCandidates();
    const b = await createMockScreenerService().listCandidates();
    expect(a).toEqual(b);
  });
});
