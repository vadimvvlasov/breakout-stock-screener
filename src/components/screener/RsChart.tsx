import type { ReactElement } from "react";

const COLORS = ["stroke-chart-1", "stroke-chart-2", "stroke-chart-4"];
const DASH = ["", "6 3", "2 3"];

// Draws API-provided log(Stock / ETF) series for the last 52 weeks, each
// scaled to its own range. Series differ by color and dash pattern.
export function RsChart({ series }: { series: Record<string, Array<number>> }): ReactElement {
  const W = 900;
  const H = 160;
  const names = Object.keys(series);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Relative strength lines vs ${names.join(", ")}, last 52 weeks`}>
        {names.map((name, k) => {
          const ratio = (series[name] ?? []).slice(-53, -1);
          const max = Math.max(...ratio);
          const min = Math.min(...ratio);
          const range = max - min === 0 ? 1 : max - min;
          const pts = ratio
            .map((r, i) => `${((i / Math.max(ratio.length - 1, 1)) * W).toFixed(1)},${(6 + ((max - r) / range) * (H - 12)).toFixed(1)}`)
            .join(" ");
          return (
            <polyline key={name} points={pts} fill="none" strokeWidth={2} strokeDasharray={DASH[k] ?? ""} className={COLORS[k] ?? "stroke-foreground"} />
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {names.map((name, k) => (
          <span key={name} className="flex items-center gap-1.5">
            <svg width="20" height="4" aria-hidden="true">
              <line x1="0" x2="20" y1="2" y2="2" strokeWidth={3} strokeDasharray={DASH[k] ?? ""} className={COLORS[k] ?? "stroke-foreground"} />
            </svg>
            Stock / {name}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
