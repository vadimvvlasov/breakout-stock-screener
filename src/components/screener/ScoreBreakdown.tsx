import type { ReactElement } from "react";
import type { ScoreBreakdown as Score } from "@/lib/screener/types";

const PARTS: Array<{ key: keyof Omit<Score, "total">; label: string; max: number }> = [
  { key: "relativeStrength", label: "Относительная сила", max: 30 },
  { key: "baseStructure", label: "Структура базы", max: 25 },
  { key: "pricePosition", label: "Положение цены", max: 15 },
  { key: "volume", label: "Объём", max: 15 },
  { key: "volatility", label: "Сжатие волатильности", max: 10 },
  { key: "correctionResilience", label: "Устойчивость в коррекциях", max: 5 },
];

export function ScoreBreakdown({ score }: { score: Score }): ReactElement {
  return (
    <ul className="space-y-3">
      {PARTS.map((p) => (
        <li key={p.key}>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{p.label}</span>
            <span className="font-mono">
              {score[p.key].toFixed(1)} / {p.max}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(score[p.key] / p.max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
