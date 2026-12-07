import type { ReactElement } from "react";
import { formatNumber, formatPct } from "@/lib/format";
import type { RelativeStrength } from "@/lib/screener/types";

const ROLE_LABELS = { spy: "SPY", sector: "Sector", industry: "Industry" } as const;

export function RelativeStrengthTable({ rows }: { rows: Array<RelativeStrength> }): ReactElement {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[850px] whitespace-nowrap text-right text-sm">
        <caption className="text-left font-semibold">Relative Strength · backend values</caption>
        <thead className="border-b border-border text-xs text-muted-foreground">
          <tr>
            <th className="py-2 text-left font-normal">Benchmark</th>
            <th className="font-normal">6M return</th>
            <th className="font-normal">6M margin</th>
            <th className="font-normal">12M return</th>
            <th className="font-normal">12M margin</th>
            <th className="font-normal">RS from 52w high</th>
            <th className="font-normal">RS slope</th>
            <th className="font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.role} className="border-b border-border/60">
              <th scope="row" className="py-3 text-left font-normal">
                {ROLE_LABELS[row.role]}
                <span className="block text-xs text-muted-foreground">
                  {row.role === "industry" && row.ticker === null
                    ? "Industry ETF: none mapped"
                    : (row.ticker ?? "—")}
                </span>
              </th>
              <td>{formatPct(row.return_6m)}</td>
              <td>{formatPct(row.margin_6m)}</td>
              <td>{formatPct(row.return_12m)}</td>
              <td>{formatPct(row.margin_12m)}</td>
              <td>{formatPct(row.rs_distance_from_high)}</td>
              <td>{formatNumber(row.rs_slope, 3)}</td>
              <td>
                {row.status}
                <span className="block text-xs text-muted-foreground">
                  {row.passed === null ? "Not evaluated" : row.passed ? "Passed" : "Failed"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
