import { useEffect, useRef } from "react";
import type { ReactElement } from "react";
import { chartColor } from "@/lib/chart-theme";
import type { Bar } from "@/lib/screener/types";

const COLORS = ["--chart-1", "--chart-2", "--chart-4"];

// Display API-computed log ratios with date-aligned series and a common scale.
export function RsChart({
  series,
  bars,
}: {
  series: Record<string, Array<number>>;
  bars: Array<Bar>;
}): ReactElement {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    let cleanup = (): void => {};
    const mount = async (): Promise<void> => {
      const { createChart, LineSeries, LineStyle, ColorType } = await import("lightweight-charts");
      const el = container.current;
      if (el === null || cancelled) {
        return;
      }
      const chart = createChart(el, {
        autoSize: true,
        layout: {
          background: { type: ColorType.Solid, color: chartColor("--card") },
          textColor: chartColor("--chart-text"),
        },
        grid: {
          vertLines: { color: chartColor("--chart-grid") },
          horzLines: { color: chartColor("--chart-grid") },
        },
      });
      Object.entries(series).forEach(([name, values], index) => {
        const line = chart.addSeries(LineSeries, {
          color: chartColor(COLORS[index] ?? "--chart-1"),
          lineWidth: 2,
          lineStyle:
            index === 0 ? LineStyle.Solid : index === 1 ? LineStyle.Dashed : LineStyle.Dotted,
          title: name,
          priceFormat: { type: "price", precision: 4, minMove: 0.0001 },
        });
        line.setData(
          values.slice(-53, -1).flatMap((value, i) => {
            const bar = bars[bars.length - 53 + i];
            return bar === undefined ? [] : [{ time: bar.date, value }];
          }),
        );
      });
      chart.timeScale().fitContent();
      cleanup = (): void => {
        chart.remove();
      };
    };
    void mount();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [series, bars]);
  return (
    <figure>
      <div
        ref={container}
        className="rs-chart"
        role="img"
        aria-label="Relative strength log ratio series, 52 completed weekly observations"
      />
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {Object.keys(series).map((name, i) => (
          <span key={name}>
            {i === 0 ? "━━" : i === 1 ? "┄┄" : "···"} Stock / {name}
          </span>
        ))}
      </figcaption>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs">Relative Strength data table</summary>
        <div className="mt-2 max-h-56 overflow-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr>
                <th className="text-left">Date</th>
                {Object.keys(series).map((name) => (
                  <th key={name}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bars.slice(-53, -1).map((bar, i) => (
                <tr key={bar.date} className="border-t border-border">
                  <th className="py-1 text-left font-normal">{bar.date}</th>
                  {Object.entries(series).map(([name, values]) => (
                    <td key={name}>{values[values.length - 53 + i]?.toFixed(4) ?? "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
