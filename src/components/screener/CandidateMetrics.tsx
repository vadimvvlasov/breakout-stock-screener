import type { ReactElement } from "react";
import { formatInt, formatNumber, formatPct, formatPrice } from "@/lib/format";
import type { CandidateDetail } from "@/lib/screener/types";

export function CandidateMetrics({ data }: { data: CandidateDetail }): ReactElement {
  const metrics = [
    { label: "Base duration", value: `${formatInt(data.base?.weeks ?? null)} weeks` },
    { label: "Depth", value: formatPct(data.base?.depth ?? null) },
    { label: "Resistance", value: formatPrice(data.base?.resistance ?? null) },
    { label: "Position in base", value: formatPct(data.price_position.position, 0) },
    {
      label: "Distance to resistance",
      value: formatPct(data.price_position.distance_to_resistance),
    },
    { label: "Rising lows", value: formatPct(data.rising_lows?.positive_share ?? null, 0) },
    { label: "ATR% first third", value: formatPct(data.volatility?.atr_pct_first_third ?? null) },
    { label: "ATR% last third", value: formatPct(data.volatility?.atr_pct_last_third ?? null) },
    { label: "Up/down volume ratio", value: formatNumber(data.volume?.up_down_ratio ?? null, 2) },
  ];
  return (
    <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
      {metrics.map((metric) => (
        <div key={metric.label} className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{metric.label}</dt>
          <dd>{metric.value}</dd>
        </div>
      ))}
    </dl>
  );
}
