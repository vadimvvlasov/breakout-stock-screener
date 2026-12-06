import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { LoadError, MissingPage } from "@/components/screener/RouteStates";
import { pageHead } from "@/lib/metadata";
import { dataHealthQuery } from "@/services";
export const Route = createFileRoute("/data-health")({
  loader: ({ context }) => context.queryClient.ensureQueryData(dataHealthQuery),
  head: () =>
    pageHead(
      "Data Health",
      "Inspect the source snapshot, benchmark availability, coverage and point-in-time limitations.",
    ),
  component: DataHealth,
  errorComponent: LoadError,
  notFoundComponent: MissingPage,
});
function DataHealth(): ReactElement {
  const { data } = useSuspenseQuery(dataHealthQuery);
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-semibold">Data Health</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {data.status.provider} · {data.status.snapshotId} · As of {data.status.asOf}
      </p>
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-semibold">Coverage & quality checks</h2>
          <ul>
            {data.checks.map((c) => (
              <li key={c.label} className="border-t border-border py-4">
                <p className="text-sm font-medium">
                  <span
                    className={
                      c.status === "ok"
                        ? "text-success"
                        : c.status === "warning"
                          ? "text-warning"
                          : "text-destructive"
                    }
                  >
                    {c.status === "ok"
                      ? "✓ OK"
                      : c.status === "warning"
                        ? "⚠ Warning"
                        : "✕ Limitation"}
                  </span>{" "}
                  · {c.label}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{c.detail}</p>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-3 font-semibold">Benchmark availability</h2>
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left">
              <tr>
                <th className="py-2">ETF</th>
                <th>Availability</th>
                <th className="text-right">Weekly bars</th>
              </tr>
            </thead>
            <tbody>
              {data.benchmarks.map((b) => (
                <tr key={b.ticker} className="border-b border-border">
                  <td className="py-2 font-medium">{b.ticker}</td>
                  <td>{b.available ? "Available" : "Missing"}</td>
                  <td className="text-right">{b.weeks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section className="mt-6 border-t border-border pt-4">
        <h2 className="font-semibold">Known limitations</h2>
        <p className="mt-2 text-sm text-warning">{data.status.pitStatus}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {data.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
