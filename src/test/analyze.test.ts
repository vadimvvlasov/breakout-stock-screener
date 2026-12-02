import { describe, expect, it } from "vitest";
import { classifyState, scoreCandidate } from "@/lib/screener/analyze";
import type { Bar } from "@/lib/screener/types";

const week = (close: number, volume: number): Bar => ({
  date: "2026-01-01",
  open: close,
  high: close + 1,
  low: close - 1,
  close,
  volume,
});
const prior = Array.from({ length: 10 }, () => week(98, 1000));

describe("classifyState", () => {
  it("confirms a breakout: weekly close ≥ resistance + 0.5 ATR on ≥1.5× volume", () => {
    expect(classifyState(week(101, 1500), prior, 101, 100, 2)).toBe("confirmed-breakout");
  });

  it("is not confirmed when volume is below 1.5× the 10-week average", () => {
    expect(classifyState(week(101, 1400), prior, 101, 100, 2)).toBe("breakout-watch");
  });

  it("is not confirmed when the close is less than 0.5 ATR above resistance", () => {
    expect(classifyState(week(100.5, 3000), prior, 100.5, 100, 2)).toBe("breakout-watch");
  });

  it("is breakout watch when only the daily close is above resistance", () => {
    expect(classifyState(week(99, 1000), prior, 100.2, 100, 2)).toBe("breakout-watch");
  });

  it("is pre-breakout while the daily close is below resistance", () => {
    expect(classifyState(week(97, 1000), prior, 98, 100, 2)).toBe("pre-breakout");
  });
});

describe("scoreCandidate", () => {
  const perfect = {
    base: {
      startIndex: 0,
      weeks: 20,
      highestHigh: 100,
      lowestLow: 90,
      depthPct: 10,
      resistance: 100,
      touches: 3,
      swingLows: 4,
      higherLowsRatio: 1,
      lowsSlope: 1,
    },
    position: 1,
    distanceToResistancePct: 1,
    relativeStrength: [{ benchmark: "SPY", distanceFromHighPct: 0, slope: 1, passes: true }],
    atrCompressionPct: 30,
    volume: 15,
    correction: null,
  };

  it("a perfect candidate scores 100 split 30/25/15/15/10/5", () => {
    expect(scoreCandidate(perfect)).toEqual({
      relativeStrength: 30,
      baseStructure: 25,
      pricePosition: 15,
      volume: 15,
      volatility: 10,
      correctionResilience: 5,
      total: 100,
    });
  });

  it("missing industry comparison does not lower the RS score", () => {
    const two = scoreCandidate({
      ...perfect,
      relativeStrength: [
        { benchmark: "SPY", distanceFromHighPct: 0, slope: 1, passes: true },
        { benchmark: "XLK", distanceFromHighPct: 0, slope: 1, passes: true },
      ],
    });
    expect(two.relativeStrength).toBe(30);
  });

  it("ATR compression below 20% gives only partial volatility points", () => {
    expect(scoreCandidate({ ...perfect, atrCompressionPct: 10 }).volatility).toBe(5);
  });
});
