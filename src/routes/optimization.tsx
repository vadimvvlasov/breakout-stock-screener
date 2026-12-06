import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/optimization")({
  head: () => pageHead("Optimization", "Parameter experiment and validation availability."),
  component: Optimization,
});
function Optimization(): ReactElement {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-semibold">Optimization</h1>
      <section className="mt-6 border-y border-border py-6">
        <h2 className="font-semibold">Experiments unavailable</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          The mock service does not support parameter experiments, validation splits or walk-forward
          runs. No invented optimization results are displayed.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Optimization requires a verified backtesting engine and a reserved final holdout period.
        </p>
      </section>
    </main>
  );
}
