import type { ReactElement } from "react";
import { formatNumber } from "@/lib/format";
import type { Score } from "@/lib/screener/types";

export function ScoreBreakdown({ score }: { score: Score }): ReactElement {
  const redistributed = score.groups.some((group) => group.nominal_weight !== group.effective_weight);
  return (
    <div>
      <table className="w-full text-sm">
        <caption className="sr-only">Quality rating by ADR-015 group</caption>
        <thead className="border-b border-border text-left text-xs text-muted-foreground">
          <tr>
            <th className="py-2 font-normal">Group</th>
            <th className="py-2 text-right font-normal">Points</th>
            <th className="py-2 text-right font-normal">Effective / nominal</th>
          </tr>
        </thead>
        <tbody>
          {score.groups.map((group) => (
            <tr key={group.key} className="border-b border-border/60 last:border-0">
              <th scope="row" className="py-2 text-left font-normal">
                {group.label}
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {group.status === "redistributed"
                    ? "Weight redistributed"
                    : group.status === "no_input"
                      ? "No input"
                      : "Scored"}
                </span>
              </th>
              <td className="py-2 text-right">{formatNumber(group.points)}</td>
              <td className="py-2 text-right">
                {formatNumber(group.effective_weight, 2)} / {formatNumber(group.nominal_weight, 0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm font-semibold">Total: {formatNumber(score.total)} / 100</p>
      {redistributed && (
        <p className="mt-2 text-xs text-muted-foreground">
          Effective weights are supplied by the backend after unavailable inputs are redistributed.
          Nominal weights show the original rating model.
        </p>
      )}
      {score.industry_absent && (
        <p className="mt-2 text-xs text-muted-foreground">
          Industry benchmark is absent; the backend applied its redistribution policy.
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        This is a quality ranking, not a probability or trade recommendation.
      </p>
    </div>
  );
}
