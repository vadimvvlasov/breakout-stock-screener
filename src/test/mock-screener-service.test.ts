import { describe, expect, it } from "vitest";
import type { CandidateQuery } from "@/services/screener-service";
import { createMockScreenerService } from "@/services/mock/mock-screener-service";

const query: CandidateQuery = {
  search: "",
  states: [],
  sector: "",
  minScore: 0,
  sort: "score",
  dir: "desc",
  page: 1,
  pageSize: 100,
};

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
    const scores = (
      await service.listCandidates({
        ...query,
        states: ["pre-breakout", "breakout-watch", "confirmed-breakout"],
      })
    ).items.map((c) => c.analysis.score.total);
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

describe("mock service result controls", () => {
  const service = createMockScreenerService();
  it("searches ticker and company in the service", async () => {
    const byTicker = await service.listCandidates({ ...query, search: "nvlx" });
    const byName = await service.listCandidates({ ...query, search: "Novalux" });
    expect(byTicker.items.map((c) => c.info.ticker)).toEqual(["NVLX"]);
    expect(byName.items.map((c) => c.info.ticker)).toEqual(["NVLX"]);
  });
  it("returns only requested states and sectors", async () => {
    const result = await service.listCandidates({
      ...query,
      states: ["pre-breakout"],
      sector: "Information Technology",
    });
    expect(result.total).toBeGreaterThan(0);
    expect(
      result.items.every(
        (c) => c.analysis.state === "pre-breakout" && c.info.sector === "Information Technology",
      ),
    ).toBe(true);
  });
  it("bounds rendering to the requested page size without duplicate rows", async () => {
    const first = await service.listCandidates({ ...query, pageSize: 3, page: 1 });
    const second = await service.listCandidates({ ...query, pageSize: 3, page: 2 });
    expect(first.items).toHaveLength(3);
    expect(second.items).toHaveLength(3);
    expect(first.items.some((c) => second.items.some((d) => c.info.ticker === d.info.ticker))).toBe(
      false,
    );
  });
  it("applies minimum score and keeps missing ratings last", async () => {
    const result = await service.listCandidates({ ...query, minScore: 80 });
    expect(result.total).toBeGreaterThan(0);
    expect(
      result.items.every((c) => c.analysis.state !== "rejected" && c.analysis.score.total >= 80),
    ).toBe(true);
    const sorted = await service.listCandidates({ ...query, sort: "score", dir: "asc" });
    expect(sorted.items.at(-1)?.analysis.state).toBe("rejected");
  });
  it("daily bars match their weekly OHLC range and final daily close", async () => {
    const detail = await service.getCandidate("NVLX");
    expect(detail?.daily.at(-1)?.close).toBe(detail?.lastDailyClose);
    const week = detail?.weekly.at(0);
    const days = detail?.daily.slice(0, 5) ?? [];
    expect(days).toHaveLength(5);
    expect(Math.max(...days.map((b) => b.high))).toBe(week?.high);
    expect(Math.min(...days.map((b) => b.low))).toBe(week?.low);
    expect(days.at(-1)?.close).toBe(week?.close);
  });
});
