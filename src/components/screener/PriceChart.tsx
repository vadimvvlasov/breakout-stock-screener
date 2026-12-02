import type { ReactElement } from "react";
import type { Bar } from "@/lib/screener/types";

interface Props {
  bars: Array<Bar>;
  resistance: number | null;
  baseStartIndex: number | null;
  weeks?: number;
}

// Weekly candlesticks with the base window shaded and resistance drawn.
export function PriceChart({ bars, resistance, baseStartIndex, weeks = 70 }: Props): ReactElement {
  const offset = Math.max(0, bars.length - weeks);
  const shown = bars.slice(offset);
  const W = 900;
  const H = 320;
  const pad = 8;
  const hi = Math.max(...shown.map((b) => b.high), resistance ?? 0);
  const lo = Math.min(...shown.map((b) => b.low));
  const y = (v: number): number => pad + ((hi - v) / (hi - lo)) * (H - pad * 2);
  const step = W / shown.length;
  const baseX = baseStartIndex === null ? null : Math.max(0, (baseStartIndex - offset) * step);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label="Недельный график цены"
    >
      {baseX !== null && (
        <rect x={baseX} y={0} width={W - baseX - step} height={H} className="fill-primary/5" />
      )}
      {shown.map((b, i) => {
        const up = b.close >= b.open;
        const x = i * step + step / 2;
        const cls = up ? "stroke-success fill-success" : "stroke-destructive fill-destructive";
        return (
          <g key={b.date} className={cls}>
            <line x1={x} x2={x} y1={y(b.high)} y2={y(b.low)} strokeWidth={1} />
            <rect
              x={x - step * 0.32}
              width={step * 0.64}
              y={y(Math.max(b.open, b.close))}
              height={Math.max(1, Math.abs(y(b.open) - y(b.close)))}
            />
          </g>
        );
      })}
      {resistance !== null && (
        <g>
          <line
            x1={0}
            x2={W}
            y1={y(resistance)}
            y2={y(resistance)}
            className="stroke-primary"
            strokeDasharray="6 4"
            strokeWidth={1.5}
          />
          <text x={6} y={y(resistance) - 6} className="fill-primary font-mono text-[12px]">
            Сопротивление {resistance.toFixed(2)}
          </text>
        </g>
      )}
    </svg>
  );
}
