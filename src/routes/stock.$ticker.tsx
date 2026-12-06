import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { MarketChart } from "@/components/screener/MarketChart";
import { RsChart } from "@/components/screener/RsChart";
import { ScoreBreakdown } from "@/components/screener/ScoreBreakdown";
import { EVIDENCE_LABELS, GROUP_LABELS, STATE_HINTS } from "@/components/screener/labels";
import { StateBadge } from "@/components/screener/StateBadge";
import { LoadError, MissingPage } from "@/components/screener/RouteStates";
import {
  formatCompactDollars,
  formatInt,
  formatNumber,
  formatPct,
  formatPrice,
} from "@/lib/format";
import { pageHead } from "@/lib/metadata";
import { viewSchema } from "@/lib/screener-view";
import type { EvidenceGroup } from "@/lib/screener/types";
import { candidateQuery } from "@/services";

export const Route = createFileRoute("/stock/$ticker")({
  validateSearch: viewSchema,
  loader: async ({ context, params }) => {
    const detail = await context.queryClient.ensureQueryData(candidateQuery(params.ticker));
    if (detail === null) {
      throw notFound();
    }
    return { ticker: detail.info.ticker, name: detail.info.name };
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData === undefined ? "Candidate details" : `${loaderData.ticker} — ${loaderData.name}`,
      "Inspect the candidate's base, price, relative strength, eligibility evidence and data provenance.",
    ),
  component: StockPage,
  errorComponent: LoadError,
  notFoundComponent: MissingPage,
});
const GROUPS: Array<EvidenceGroup> = [
  "universe",
  "trend",
  "base",
  "rs",
  "position",
  "volume",
  "volatility",
  "corrections",
  "data",
];
function StockPage(): ReactElement {
  const { ticker } = Route.useParams();
  const view = Route.useSearch();
  const { data } = useSuspenseQuery(candidateQuery(ticker));
  if (data === null) {
    return <MissingPage />;
  }
  const a = data.analysis;
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <Link to="/" search={view} className="text-sm text-primary">
        ← Back to results
      </Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{data.info.ticker}</h1>
            <StateBadge state={a.state} />
          </div>
          <p className="mt-1 text-sm">
            {data.info.name} · {data.info.exchange}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {data.info.sector} / {data.info.industry}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{STATE_HINTS[a.state]}</p>
        </div>
        <div className="flex gap-6">
          <div>
            <p className="text-xs text-muted-foreground">Daily close · {data.lastDailyDate}</p>
            <p className="text-xl font-semibold">{formatPrice(data.lastDailyClose)}</p>
            <p className="text-xs text-muted-foreground">
              Avg $ volume {formatCompactDollars(data.avgDollarVolume20d)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Quality / 100</p>
            <p className="text-xl font-semibold">
              {a.state === "rejected" ? "—" : formatNumber(a.score.total)}
            </p>
          </div>
        </div>
      </header>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2.3fr)_minmax(0,1fr)]">
        <MarketChart data={data} />
        <aside className="border-y border-border py-4">
          <h2 className="mb-3 font-semibold">Quality breakdown</h2>
          {a.base === null ? (
            <p className="text-sm text-muted-foreground">Not evaluated: no eligible base.</p>
          ) : (
            <ScoreBreakdown score={a.score} />
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Optional bonuses rank eligible setups, not breakout success probability.
          </p>
          {a.correction === null && a.base !== null && (
            <p className="mt-2 text-xs text-warning">
              Correction test: N/A. Demo rating currently assigns 5 points when no correction is
              found.
            </p>
          )}
          <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
            {[
              { label: "Base duration", value: `${formatInt(a.base?.weeks ?? null)} weeks` },
              { label: "Depth", value: formatPct(a.base?.depthPct ?? null) },
              {
                label: "Position in base",
                value: formatPct(a.position === null ? null : a.position * 100, 0),
              },
              { label: "To resistance", value: formatPct(a.distanceToResistancePct) },
              { label: "Weekly ATR(14)", value: formatNumber(a.weeklyAtr, 2) },
              { label: "ATR% compression", value: formatPct(a.atrCompressionPct) },
            ].map((m) => (
              <div key={m.label} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
      <section className="mt-6">
        <h2 className="mb-4 text-lg font-semibold">Eligibility & rating evidence</h2>
        <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {GROUPS.map((g) => {
            const items = a.evidence.filter((e) => e.group === g);
            if (items.length === 0) {
              return null;
            }
            return (
              <section key={g} className="border-t border-border pt-3">
                <h3 className="mb-2 text-sm font-semibold">{GROUP_LABELS[g]}</h3>
                <ul className="space-y-3">
                  {items.map((e) => {
                    const s = EVIDENCE_LABELS[e.status];
                    return (
                      <li
                        key={e.label}
                        className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2 text-sm"
                      >
                        <span className={s.cls}>
                          <span aria-hidden="true">{s.icon} </span>
                          {s.label}
                        </span>
                        <div>
                          <p>{e.label}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{e.detail}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </section>
      <section className="mt-6 border-t border-border pt-4">
        <h2 className="mb-3 font-semibold">Relative Strength · log(Stock / ETF)</h2>
        <RsChart series={data.rsSeries} bars={data.weekly} />
        <p className="mt-2 text-xs text-muted-foreground">
          Last 52 completed base-evaluation weeks · Each line uses its own vertical range; values
          are not directly comparable.
        </p>
      </section>
      {a.swings.length > 0 && (
        <details className="mt-5 border-t border-border py-4">
          <summary className="cursor-pointer text-sm font-semibold">
            Swing pivots & confirmation dates ({a.swings.length})
          </summary>
          <div className="mt-3 max-h-56 overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left">
                <tr>
                  <th>Type</th>
                  <th>Pivot week</th>
                  <th>Available after</th>
                  <th className="text-right">Price</th>
                </tr>
              </thead>
              <tbody>
                {a.swings.map((s) => (
                  <tr key={`${s.kind}-${s.index}`} className="border-t border-border">
                    <td className="py-2">Swing {s.kind}</td>
                    <td>{data.weekly[s.index]?.date ?? "—"}</td>
                    <td>{data.weekly[s.confirmedIndex]?.date ?? "—"}</td>
                    <td className="text-right">{formatPrice(s.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <section className="mt-5 border-t border-border py-4 text-xs">
        <h2 className="mb-2 text-sm font-semibold">Data provenance</h2>
        <p>
          {data.provenance.provider} · {data.provenance.snapshotId} · As of {data.provenance.asOf} ·{" "}
          {data.provenance.adjustmentMode}
        </p>
        <p className="mt-1 text-warning">
          ⚠ {data.provenance.pitStatus}. Fictional companies and generated prices.
        </p>
        <Link to="/data-health" className="mt-2 inline-block text-primary">
          View Data Health →
        </Link>
        <p className="mt-2 text-muted-foreground">
          Methodology v0.1 demo: rating formulas remain provisional. Historical excess-return
          checks, exact correction pivots and backtesting are not implemented.
        </p>
      </section>
    </main>
  );
}
