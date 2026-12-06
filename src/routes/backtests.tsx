import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/backtests")({
  head: () => pageHead("Backtests", "Historical strategy testing availability and limitations."),
  component: Backtests,
});
function Backtests(): ReactElement {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-semibold">Backtests</h1>
      <section className="mt-6 border-y border-border py-6">
        <h2 className="font-semibold">Historical testing unavailable</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          The mock service does not expose historical runs or a backtesting engine. No performance
          figures, trade results or run controls are shown.
        </p>
        <p className="mt-3 max-w-2xl text-sm text-warning">
          A valid historical test needs point-in-time universes, delisted stocks, canonical daily
          bars and audited entries and exits. The current synthetic snapshot does not meet these
          requirements.
        </p>
      </section>
    </main>
  );
}
