import type { ReactElement } from "react";

const COLORS = ["stroke-chart-1", "stroke-chart-2", "stroke-chart-4"];

// log(Stock / ETF) lines over the last 52 weeks, each scaled to its own range.
export function RsChart({
  stock,
  benchmarks,
}: {
  stock: Array<number>;
  benchmarks: Record<string, Array<number>>;
}): ReactElement {
  const W = 900;
  const H = 160;
  const names = Object.keys(benchmarks);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Линии относительной силы">
        {names.map((name, k) => {
          const series = benchmarks[name] ?? [];
          const n = stock.length;
          const ratio = stock
            .map((s, i) => Math.log(s / (series[i] ?? s)))
            .slice(Math.max(0, n - 53), n - 1);
          const max = Math.max(...ratio);
          const min = Math.min(...ratio);
          const pts = ratio
            .map((r, i) => {
              const x = (i / Math.max(ratio.length - 1, 1)) * W;
              const yv = 6 + ((max - r) / (max - min || 1)) * (H - 12);
              return `${x.toFixed(1)},${yv.toFixed(1)}`;
            })
            .join(" ");
          return (
            <polyline key={name} points={pts} fill="none" strokeWidth={2} className={COLORS[k] ?? "stroke-foreground"} />
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 font-mono text-xs text-muted-foreground">
        {names.map((name, k) => (
          <span key={name} className="flex items-center gap-1.5">
            <svg width="14" height="4" aria-hidden="true">
              <line x1="0" x2="14" y1="2" y2="2" strokeWidth={3} className={COLORS[k] ?? "stroke-foreground"} />
            </svg>
            / {name}
          </span>
        ))}
      </div>
    </div>
  );
}
