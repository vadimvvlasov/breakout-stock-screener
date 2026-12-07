import type { ReactElement } from "react";
import type { Provenance } from "@/lib/screener/types";

export function ProvenanceBadges({ provenance }: { provenance: Provenance }): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span
        className={
          provenance.synthetic
            ? "rounded-sm border border-warning px-1.5 py-0.5 font-semibold uppercase text-warning"
            : "rounded-sm border border-border px-1.5 py-0.5"
        }
      >
        {provenance.synthetic ? "⚠ Synthetic" : "Market data"}
      </span>
      <span className="text-muted-foreground">data_kind: {provenance.data_kind}</span>
      {provenance.pit.labels.map((label) => (
        <span key={label} className="rounded-sm border border-warning px-1.5 py-0.5 text-warning">
          {label}
        </span>
      ))}
    </div>
  );
}
