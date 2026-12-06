import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import type { IChartApi, SeriesMarker, Time } from "lightweight-charts";
import { chartColor as token } from "@/lib/chart-theme";
import { Button } from "@/components/ui/button";
import { formatPrice, formatVolume } from "@/lib/format";
import type { Bar, CandidateDetail } from "@/lib/screener/types";

function resetRange(chart: IChartApi, bars: Array<Bar>): void {
  chart
    .timeScale()
    .setVisibleLogicalRange({ from: Math.max(0, bars.length - 70), to: bars.length + 2 });
}
export function MarketChart({ data }: { data: CandidateDetail }): ReactElement {
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [frame, setFrame] = useState("weekly");
  const [overlay, setOverlay] = useState(true);
  const [table, setTable] = useState(false);
  const [selected, setSelected] = useState<Bar | null>(null);
  const [error, setError] = useState(false);
  const bars = frame === "weekly" ? data.weekly : data.daily;
  useEffect(() => {
    let cancelled = false;
    let cleanup = (): void => {};
    const mount = async (): Promise<void> => {
      const {
        createChart,
        CandlestickSeries,
        HistogramSeries,
        ColorType,
        LineStyle,
        createSeriesMarkers,
      } = await import("lightweight-charts");
      const el = container.current;
      if (cancelled || el === null) {
        return;
      }
      const chart = createChart(el, {
        autoSize: true,
        layout: {
          background: { type: ColorType.Solid, color: token("--card") },
          textColor: token("--chart-text"),
          fontFamily: "system-ui",
        },
        grid: {
          vertLines: { color: token("--chart-grid") },
          horzLines: { color: token("--chart-grid") },
        },
        timeScale: { borderColor: token("--border") },
        rightPriceScale: {
          borderColor: token("--border"),
          scaleMargins: { top: 0.08, bottom: 0.28 },
        },
      });
      chartRef.current = chart;
      const candle = chart.addSeries(CandlestickSeries, {
        upColor: token("--chart-up"),
        downColor: token("--chart-down"),
        wickUpColor: token("--chart-up"),
        wickDownColor: token("--chart-down"),
        borderVisible: false,
      });
      candle.setData(
        bars.map((b) => ({ time: b.date, open: b.open, high: b.high, low: b.low, close: b.close })),
      );
      const volume = chart.addSeries(HistogramSeries, {
        priceScaleId: "volume",
        priceFormat: { type: "volume" },
        color: token("--chart-volume"),
        lastValueVisible: false,
        priceLineVisible: false,
      });
      volume.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      volume.setData(bars.map((b) => ({ time: b.date, value: b.volume })));
      if (overlay && data.analysis.base !== null) {
        candle.createPriceLine({
          price: data.analysis.base.resistance,
          color: token("--chart-overlay"),
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
          title: "Resistance",
        });
        candle.createPriceLine({
          price: data.analysis.base.lowestLow,
          color: token("--chart-overlay"),
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          title: "Base low",
        });
        if (frame === "weekly") {
          createSeriesMarkers(
            candle,
            data.analysis.swings.flatMap((s): Array<SeriesMarker<Time>> => {
              const bar = data.weekly[s.index];
              if (bar === undefined) {
                return [];
              }
              return [
                {
                  time: bar.date,
                  position: s.kind === "high" ? "aboveBar" : "belowBar",
                  color: token("--chart-overlay"),
                  ["shape"]: "circle",
                  text: s.kind === "high" ? "H" : "L",
                },
              ];
            }),
          );
        }
      }
      chart.subscribeCrosshairMove((param) => {
        const value = param.seriesData.get(candle);
        if (value !== undefined && "close" in value) {
          const found = bars.find(
            (b) =>
              b.close === value.close &&
              b.open === value.open &&
              b.high === value.high &&
              b.low === value.low,
          );
          setSelected(found ?? null);
        }
      });
      resetRange(chart, bars);
      const recolor = (): void => {
        chart.applyOptions({
          layout: {
            background: { type: ColorType.Solid, color: token("--card") },
            textColor: token("--chart-text"),
          },
          grid: {
            vertLines: { color: token("--chart-grid") },
            horzLines: { color: token("--chart-grid") },
          },
        });
        candle.applyOptions({
          upColor: token("--chart-up"),
          downColor: token("--chart-down"),
          wickUpColor: token("--chart-up"),
          wickDownColor: token("--chart-down"),
        });
        volume.applyOptions({ color: token("--chart-volume") });
      };
      window.addEventListener("screener-theme", recolor);
      cleanup = (): void => {
        window.removeEventListener("screener-theme", recolor);
        chart.remove();
        chartRef.current = null;
      };
    };
    void mount().catch(() => {
      if (!cancelled) {
        setError(true);
      }
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [bars, data, frame, overlay]);
  const zoom = (factor: number): void => {
    const chart = chartRef.current;
    const range = chart?.timeScale().getVisibleLogicalRange();
    if (chart === null || range === null || range === undefined) {
      return;
    }
    const center = (range.from + range.to) / 2;
    const half = ((range.to - range.from) * factor) / 2;
    chart.timeScale().setVisibleLogicalRange({ from: center - half, to: center + half });
  };
  const pan = (direction: number): void => {
    const chart = chartRef.current;
    const range = chart?.timeScale().getVisibleLogicalRange();
    if (chart === null || range === null || range === undefined) {
      return;
    }
    const move = (range.to - range.from) * 0.15 * direction;
    chart.timeScale().setVisibleLogicalRange({ from: range.from + move, to: range.to + move });
  };
  const b = selected ?? bars.at(-1);
  return (
    <section className="min-w-0 border-y border-border py-4" aria-label="Price chart">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">
          {data.info.ticker} · {frame === "weekly" ? "Weekly" : "Daily"}
        </h2>
        <div className="flex flex-wrap gap-1">
          <Button
            variant={frame === "daily" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setSelected(null);
              setFrame("daily");
            }}
          >
            Daily
          </Button>
          <Button
            variant={frame === "weekly" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setSelected(null);
              setFrame("weekly");
            }}
          >
            Weekly
          </Button>
          <Button
            variant="outline"
            size="icon"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => {
              zoom(0.8);
            }}
          >
            +
          </Button>
          <Button
            variant="outline"
            size="icon"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => {
              zoom(1.25);
            }}
          >
            −
          </Button>
          <Button
            variant="outline"
            size="icon"
            title="Pan left"
            aria-label="Pan left"
            onClick={() => {
              pan(-1);
            }}
          >
            ←
          </Button>
          <Button
            variant="outline"
            size="icon"
            title="Pan right"
            aria-label="Pan right"
            onClick={() => {
              pan(1);
            }}
          >
            →
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (chartRef.current !== null) {
                resetRange(chartRef.current, bars);
              }
            }}
          >
            Reset range
          </Button>
        </div>
      </div>
      <p className="mb-2 text-xs text-muted-foreground">
        {data.provenance.provider} · {data.provenance.adjustmentMode} · {data.provenance.snapshotId}{" "}
        · Last completed bar {bars.at(-1)?.date ?? "—"} ·{" "}
        <span className="text-warning">Synthetic / Not PIT</span>
      </p>
      <div className="mb-2 min-h-5 text-xs" aria-live="off">
        {b === undefined
          ? "No bars available"
          : `${b.date} · O ${formatPrice(b.open)} · H ${formatPrice(b.high)} · L ${formatPrice(b.low)} · C ${formatPrice(b.close)} · Vol ${formatVolume(b.volume)}`}
      </div>
      {error ? (
        <p role="alert" className="py-8 text-destructive">
          Chart unavailable. OHLCV data is available in the table below.
        </p>
      ) : (
        <div
          ref={container}
          className="chart-canvas"
          role="img"
          aria-label={`${data.info.ticker} ${frame} candlesticks and separate volume area. Key levels and full bar data follow.`}
        />
      )}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={overlay}
            onChange={(e) => {
              setOverlay(e.target.checked);
            }}
          />
          Resistance, base low & weekly pivots
        </label>
        <span className="text-muted-foreground">Volume · lower area</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setTable((t) => !t);
          }}
          aria-expanded={table}
        >
          OHLCV table
        </Button>
      </div>
      {data.analysis.base !== null && (
        <p className="mt-2 text-xs text-muted-foreground">
          Base: {data.weekly[data.analysis.base.startIndex]?.date ?? "—"}–
          {data.weekly.at(-2)?.date ?? "—"} · Resistance{" "}
          {formatPrice(data.analysis.base.resistance)} · Low{" "}
          {formatPrice(data.analysis.base.lowestLow)}
        </p>
      )}
      {table && (
        <div className="mt-3 max-h-72 overflow-auto">
          <table className="w-full text-right text-xs">
            <caption className="text-left font-semibold">Last 70 completed {frame} bars</caption>
            <thead className="sticky top-0 bg-muted">
              <tr>
                {["Date", "Open", "High", "Low", "Close", "Volume"].map((h) => (
                  <th key={h} className="p-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bars.slice(-70).map((bar) => (
                <tr key={bar.date} className="border-b border-border">
                  <th scope="row" className="p-2 font-normal">
                    {bar.date}
                  </th>
                  <td>{formatPrice(bar.open)}</td>
                  <td>{formatPrice(bar.high)}</td>
                  <td>{formatPrice(bar.low)}</td>
                  <td>{formatPrice(bar.close)}</td>
                  <td>{formatVolume(bar.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
