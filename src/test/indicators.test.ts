import { describe, expect, it } from "vitest";
import {
  averageTrueRange,
  clusterResistance,
  findSwings,
  higherLowsRatio,
  isResilient,
  linearSlope,
  rangePosition,
} from "@/lib/screener/indicators";
import type { Bar } from "@/lib/screener/types";

const bar = (high: number, low: number, close = (high + low) / 2): Bar => ({
  date: "2026-01-01",
  open: close,
  high,
  low,
  close,
  volume: 1000,
});

describe("findSwings", () => {
  it("needs a higher high than two bars on each side", () => {
    const bars = [bar(10, 9), bar(11, 9.5), bar(13, 10), bar(12, 9.8), bar(11, 9.6)];
    expect(findSwings(bars).highs).toEqual([{ index: 2, price: 13 }]);
  });

  it("never confirms a swing in the last two bars", () => {
    const bars = [bar(10, 9), bar(11, 9.5), bar(12, 10), bar(13, 10.5), bar(14, 11)];
    expect(findSwings(bars).highs).toEqual([]);
  });

  it("finds a swing low below two bars on each side", () => {
    const bars = [bar(12, 10), bar(11.5, 9.5), bar(11, 8), bar(11.2, 9), bar(11.4, 9.2)];
    expect(findSwings(bars).lows).toEqual([{ index: 2, price: 8 }]);
  });
});

describe("clusterResistance", () => {
  it("groups highs within one ATR and uses the median as the level", () => {
    const highs = [
      { index: 1, price: 100 },
      { index: 5, price: 101 },
      { index: 9, price: 100.4 },
      { index: 12, price: 90 },
    ];
    expect(clusterResistance(highs, 1.5)).toEqual({ level: 100.4, touches: 3 });
  });

  it("does not group highs further apart than one ATR", () => {
    const highs = [
      { index: 1, price: 100 },
      { index: 5, price: 103 },
    ];
    expect(clusterResistance(highs, 1)?.touches).toBe(1);
  });
});

describe("higherLowsRatio", () => {
  it("counts the share of rising consecutive swing lows", () => {
    const lows = [10, 11, 10.5, 12, 13].map((price, index) => ({ index, price }));
    expect(higherLowsRatio(lows)).toBe(0.75);
  });
});

describe("rangePosition", () => {
  it("is 0.75 at the start of the upper quarter", () => {
    expect(rangePosition(85, 70, 90)).toBe(0.75);
  });
});

describe("isResilient", () => {
  it("benchmark −10% allows the stock at most −8%", () => {
    expect(isResilient(10, 8)).toBe(true);
    expect(isResilient(10, 8.5)).toBe(false);
  });

  it("benchmark −15% allows the stock at most −12%", () => {
    expect(isResilient(15, 12)).toBe(true);
    expect(isResilient(15, 12.5)).toBe(false);
  });
});

describe("linearSlope and ATR", () => {
  it("slope of a line with step 2 is 2", () => {
    expect(linearSlope([1, 3, 5, 7])).toBe(2);
  });

  it("ATR of constant 2-point ranges is 2", () => {
    const bars = Array.from({ length: 20 }, () => bar(11, 9, 10));
    const atr = averageTrueRange(bars, 14);
    expect(atr[12]).toBeNull();
    expect(atr[19]).toBeCloseTo(2);
  });
});
