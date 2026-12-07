import type { ReactElement } from "react";
import type { MandatoryCheck } from "@/lib/screener/types";
import { CHECK_LABELS } from "./labels";

export function MandatoryChecks({ checks }: { checks: Array<MandatoryCheck> }): ReactElement {
  return (
    <ol className="grid gap-x-8 gap-y-5 md:grid-cols-2">
      {checks.map((check, index) => {
        const status = CHECK_LABELS[check.status];
        return (
          <li key={check.id} className="border-t border-border pt-3">
            <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 text-sm">
              <span className={status.cls}>
                <span aria-hidden="true">{status.icon} </span>
                {status.label}
              </span>
              <div>
                <p className="font-medium">
                  {index + 1}. {check.name}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{check.reason}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
