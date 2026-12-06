import type { ReactElement } from "react";
import type { ScoreBreakdown as Score } from "@/lib/screener/types";

const PARTS: Array<{ key: keyof Omit<Score, "total">; label: string; max: number }> = [
  { key: "relativeStrength", label: "Relative Strength", max: 30 },
  { key: "baseStructure", label: "Base structure", max: 25 },
  { key: "pricePosition", label: "Price position", max: 15 },
  { key: "volume", label: "Volume behavior", max: 15 },
  { key: "volatility", label: "Volatility compression", max: 10 },
  { key: "correctionResilience", label: "Correction resilience", max: 5 },
];

export function ScoreBreakdown({ score }: { score: Score }): ReactElement {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Quality rating by group</caption>
      <tbody>
        {PARTS.map((p) => (
          <tr key={p.key} className="border-b border-border/60 last:border-0">
            <th scope="row" className="py-1.5 text-left font-normal text-muted-foreground">
              {p.label}
            </th>
            <td className="w-24 py-1.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${(score[p.key] / p.max) * 100}%` }}
                />
              </div>
            </td>
            <td className="w-20 py-1.5 text-right">
              {score[p.key].toFixed(1)} / {p.max}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
