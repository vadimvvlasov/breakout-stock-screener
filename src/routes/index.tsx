import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STATE_LABELS } from "@/components/screener/labels";
import { StateBadge } from "@/components/screener/StateBadge";
import { LoadError, MissingPage } from "@/components/screener/RouteStates";
import {
  formatCompactDollars,
  formatExactDollars,
  formatInt,
  formatNumber,
  formatPct,
  formatPrice,
} from "@/lib/format";
import { pageHead } from "@/lib/metadata";
import { PRESETS, STATES, toCandidateQuery, viewSchema } from "@/lib/screener-view";
import type { CandidateSummary } from "@/lib/screener/types";
import { cn } from "@/lib/utils";
import { candidatesQuery, dataStatusQuery } from "@/services";
import type { SortKey } from "@/services";

export const Route = createFileRoute("/")({
  validateSearch: viewSchema,
  loaderDeps: ({ search }) => toCandidateQuery(search),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(dataStatusQuery),
      context.queryClient.ensureQueryData(candidatesQuery(deps)),
    ]);
  },
  head: () =>
    pageHead(
      "Screener",
      "US stock candidates, base structure, relative strength and transparent quality ratings.",
    ),
  component: Index,
  errorComponent: LoadError,
  notFoundComponent: MissingPage,
});

interface Column {
  label: string;
  key: string;
  sort?: SortKey;
  value: (c: CandidateSummary) => string;
}
const OVERVIEW: Array<Column> = [
  { key: "exchange", label: "Exchange", value: (c) => c.info.exchange },
  { key: "price", label: "Price", sort: "price", value: (c) => formatPrice(c.lastDailyClose) },
  {
    key: "dollarVolume",
    label: "Avg $ volume",
    sort: "dollarVolume",
    value: (c) => formatCompactDollars(c.avgDollarVolume20d),
  },
  {
    key: "score",
    label: "Quality",
    sort: "score",
    value: (c) => (c.analysis.state === "rejected" ? "—" : formatNumber(c.analysis.score.total)),
  },
  {
    key: "baseWeeks",
    label: "Base · wk",
    sort: "baseWeeks",
    value: (c) => formatInt(c.analysis.base?.weeks ?? null),
  },
  {
    key: "position",
    label: "Position",
    sort: "position",
    value: (c) => formatPct(c.analysis.position === null ? null : c.analysis.position * 100, 0),
  },
  {
    key: "distance",
    label: "To resistance",
    sort: "distance",
    value: (c) => formatPct(c.analysis.distanceToResistancePct),
  },
];
const BASE: Array<Column> = [
  {
    key: "resistance",
    label: "Resistance",
    value: (c) => formatPrice(c.analysis.base?.resistance ?? null),
  },
  { key: "low", label: "Base low", value: (c) => formatPrice(c.analysis.base?.lowestLow ?? null) },
  {
    key: "high",
    label: "Base high",
    value: (c) => formatPrice(c.analysis.base?.highestHigh ?? null),
  },
  {
    key: "depth",
    label: "Depth",
    sort: "depth",
    value: (c) => formatPct(c.analysis.base?.depthPct ?? null),
  },
  {
    key: "touches",
    label: "Touches",
    sort: "touches",
    value: (c) => formatInt(c.analysis.base?.touches ?? null),
  },
  { key: "lows", label: "Swing lows", value: (c) => formatInt(c.analysis.base?.swingLows ?? null) },
  {
    key: "rising",
    label: "Rising lows",
    value: (c) =>
      formatPct(c.analysis.base === null ? null : c.analysis.base.higherLowsRatio * 100, 0),
  },
];
const RS: Array<Column> = [
  {
    key: "spy",
    label: "SPY · from high",
    value: (c) =>
      formatPct(
        c.analysis.relativeStrength.find((r) => r.benchmark === "SPY")?.distanceFromHighPct ?? null,
      ),
  },
  { key: "sector", label: "Sector ETF", value: (c) => c.info.sectorEtf },
  {
    key: "sectorDistance",
    label: "Sector · from high",
    value: (c) =>
      formatPct(
        c.analysis.relativeStrength.find((r) => r.benchmark === c.info.sectorEtf)
          ?.distanceFromHighPct ?? null,
      ),
  },
  { key: "industry", label: "Industry ETF", value: (c) => c.info.industryEtf ?? "N/A" },
  {
    key: "industryDistance",
    label: "Industry · from high",
    value: (c) =>
      formatPct(
        c.analysis.relativeStrength.find((r) => r.benchmark === c.info.industryEtf)
          ?.distanceFromHighPct ?? null,
      ),
  },
];
const VOLUME: Array<Column> = [
  {
    key: "dollarVolume",
    label: "Avg $ volume",
    sort: "dollarVolume",
    value: (c) => formatCompactDollars(c.avgDollarVolume20d),
  },
  { key: "atr", label: "Weekly ATR(14)", value: (c) => formatNumber(c.analysis.weeklyAtr, 2) },
  {
    key: "compression",
    label: "ATR% compression",
    value: (c) => formatPct(c.analysis.atrCompressionPct),
  },
  {
    key: "volumeScore",
    label: "Volume points / 15",
    value: (c) => (c.analysis.base === null ? "—" : formatNumber(c.analysis.score.volume)),
  },
];
interface ColumnPresets {
  [preset: string]: Array<Column>;
}
const COLUMNS: ColumnPresets = {
  overview: OVERVIEW,
  base: BASE,
  rs: RS,
  volume: VOLUME,
};

function Index(): ReactElement {
  const view = Route.useSearch();
  const navigate = Route.useNavigate();
  const query = toCandidateQuery(view);
  const client = useQueryClient();
  const { data: status } = useSuspenseQuery(dataStatusQuery);
  const { data: page } = useSuspenseQuery(candidatesQuery(query));
  const [term, setTerm] = useState(view.q ?? "");
  useEffect(() => {
    setTerm(view.q ?? "");
  }, [view.q]);
  useEffect(() => {
    if (term === (view.q ?? "")) {
      return () => {};
    }
    const timer = window.setTimeout(() => {
      void navigate({ search: (prev) => ({ ...prev, q: term, page: 1 }), replace: true });
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [term, view.q, navigate]);
  const columns = COLUMNS[view.preset ?? "overview"] ?? OVERVIEW;
  const hidden = view.hidden?.split(",").filter((h) => h !== "") ?? [];
  const setHidden = (values: Array<string>): void => {
    void navigate({ search: (prev) => ({ ...prev, hidden: values.join(",") }) });
  };
  const shown = columns.filter((c) => !hidden.includes(c.key));
  const cell = view.density === "comfortable" ? "px-3 py-4" : "px-3 py-2";
  const active = status.universeSize - status.counts.rejected;
  const sortColumn = (key: SortKey): void => {
    void navigate({
      search: (prev) => ({
        ...prev,
        sort: key,
        dir: query.sort === key && query.dir === "desc" ? "asc" : "desc",
        page: 1,
      }),
    });
  };
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-medium text-muted-foreground">US EQUITIES · NYSE / NASDAQ</p>
          <h1 className="mt-1 text-2xl font-semibold">Pre-breakout stock screener</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quality ranking of continuation bases — not a probability or trade recommendation.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void client.invalidateQueries({ queryKey: ["candidates"] });
            void client.invalidateQueries(dataStatusQuery);
          }}
        >
          ↻ Refresh
        </Button>
      </header>
      <dl className="mt-5 grid grid-cols-2 gap-4 border-b border-border pb-5 sm:grid-cols-4">
        {[
          { label: "Universe", value: status.universeSize },
          { label: "Pre-breakout", value: status.counts["pre-breakout"] },
          { label: "Breakout watch", value: status.counts["breakout-watch"] },
          { label: "Confirmed breakout", value: status.counts["confirmed-breakout"] },
        ].map((s) => (
          <div key={s.label}>
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="mt-1 text-xl font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-1" aria-label="Candidate status filters">
        {["active", ...STATES, "all"].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={(view.state ?? "active") === s ? "secondary" : "ghost"}
            aria-pressed={(view.state ?? "active") === s}
            onClick={() => {
              void navigate({ search: (prev) => ({ ...prev, state: s, page: 1 }) });
            }}
          >
            {s === "active"
              ? `Candidates (${active})`
              : s === "all"
                ? "All"
                : STATE_LABELS[STATES.find((v) => v === s) ?? "rejected"]}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 text-xs font-medium">
          Ticker or company
          <Input
            className="mt-1 h-9"
            aria-label="Ticker or company"
            placeholder="Search ticker or company…"
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
            }}
          />
        </label>
        <label className="text-xs font-medium">
          Sector
          <select
            aria-label="Sector"
            className="control mt-1"
            value={view.sector ?? ""}
            onChange={(e) => {
              void navigate({ search: (prev) => ({ ...prev, sector: e.target.value, page: 1 }) });
            }}
          >
            <option value="">All sectors</option>
            {page.sectors.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="w-24 text-xs font-medium">
          Min. quality
          <Input
            aria-label="Minimum quality"
            type="number"
            min={0}
            max={100}
            className="mt-1 h-9"
            value={view.minScore ?? 0}
            onChange={(e) => {
              void navigate({
                search: (prev) => ({ ...prev, minScore: Number(e.target.value), page: 1 }),
              });
            }}
          />
        </label>
        <label className="text-xs font-medium">
          View
          <select
            aria-label="View"
            className="control mt-1"
            value={view.preset ?? "overview"}
            onChange={(e) => {
              setHidden([]);
              void navigate({ search: (prev) => ({ ...prev, preset: e.target.value }) });
            }}
          >
            {PRESETS.map((p) => (
              <option key={p} value={p}>
                {p === "rs"
                  ? "Relative Strength"
                  : p === "volume"
                    ? "Volume & Volatility"
                    : p === "base"
                      ? "Base Structure"
                      : "Overview"}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium">
          Density
          <select
            aria-label="Density"
            className="control mt-1"
            value={view.density ?? "compact"}
            onChange={(e) => {
              void navigate({ search: (prev) => ({ ...prev, density: e.target.value }) });
            }}
          >
            <option value="compact">Compact</option>
            <option value="comfortable">Comfortable</option>
          </select>
        </label>
        <details className="relative">
          <summary className="cursor-pointer rounded-md border border-input px-3 py-2 text-sm">
            Columns
          </summary>
          <div className="absolute right-0 z-30 mt-1 min-w-48 border border-border bg-popover p-3 text-sm shadow-sm">
            {columns.map((c) => (
              <label key={c.key} className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  checked={!hidden.includes(c.key)}
                  onChange={(e) => {
                    setHidden(
                      e.target.checked ? hidden.filter((h) => h !== c.key) : [...hidden, c.key],
                    );
                  }}
                />
                {c.label}
              </label>
            ))}
          </div>
        </details>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setTerm("");
            void navigate({ search: { state: "all" } });
          }}
        >
          Clear all
        </Button>
      </div>
      <p className="my-3 text-xs text-muted-foreground" role="status">
        {page.total} results · Sorted by{" "}
        {columns.find((c) => c.sort === query.sort)?.label ?? query.sort}{" "}
        {query.dir === "desc" ? "↓" : "↑"}
        {query.search === "" ? "" : ` · Search: ${query.search}`}
        {query.sector === "" ? "" : ` · Sector: ${query.sector}`}
        {query.minScore > 0 ? ` · Quality ≥ ${query.minScore}` : ""}
      </p>
      <div className="max-h-[660px] overflow-auto border-y border-border">
        <table className="w-full whitespace-nowrap text-sm">
          <caption className="sr-only">Candidate results for snapshot {status.snapshotId}</caption>
          <thead className="sticky top-0 z-20 bg-muted text-xs">
            <tr>
              <th
                className={cn("sticky left-0 z-20 min-w-44 bg-muted text-left", cell)}
                aria-sort={
                  query.sort === "ticker"
                    ? query.dir === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    sortColumn("ticker");
                  }}
                >
                  Ticker {query.sort === "ticker" ? (query.dir === "asc" ? "↑" : "↓") : "↕"}
                </Button>
              </th>
              <th className={cn("text-left", cell)}>Status</th>
              {shown.map((c) => (
                <th
                  key={c.key}
                  className={cn(c.sort === undefined ? "text-left" : "text-right", cell)}
                  aria-sort={
                    query.sort === c.sort
                      ? query.dir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  {c.sort === undefined ? (
                    c.label
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (c.sort !== undefined) {
                          sortColumn(c.sort);
                        }
                      }}
                    >
                      {c.label} {query.sort === c.sort ? (query.dir === "asc" ? "↑" : "↓") : "↕"}
                    </Button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.items.map((c) => (
              <tr
                key={c.info.ticker}
                className="group border-b border-border/60 hover:bg-accent focus-within:bg-accent"
              >
                <th
                  scope="row"
                  className={cn(
                    "sticky left-0 z-10 bg-background text-left font-normal group-hover:bg-accent group-focus-within:bg-accent",
                    cell,
                  )}
                >
                  <Link
                    to="/stock/$ticker"
                    params={{ ticker: c.info.ticker }}
                    search={view}
                    className="font-semibold text-primary"
                  >
                    {c.info.ticker}
                  </Link>
                  <div
                    className="max-w-48 truncate text-xs text-muted-foreground"
                    title={c.info.name}
                  >
                    {c.info.name}
                  </div>
                </th>
                <td className={cell}>
                  <StateBadge state={c.analysis.state} />
                </td>
                {shown.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      col.sort !== undefined ||
                        !["exchange", "sector", "industry"].includes(col.key)
                        ? "text-right"
                        : "text-left",
                      cell,
                    )}
                    title={
                      col.key === "dollarVolume"
                        ? formatExactDollars(c.avgDollarVolume20d)
                        : undefined
                    }
                  >
                    {col.value(c)}
                  </td>
                ))}
              </tr>
            ))}
            {page.items.length === 0 && (
              <tr>
                <td className="py-14 text-center text-muted-foreground" colSpan={shown.length + 2}>
                  No candidates match these filters. Clear filters to view the universe.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <footer className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          Page {page.page} of {page.pageCount} · 10 rows per page
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page.page <= 1}
            onClick={() => {
              void navigate({ search: (prev) => ({ ...prev, page: page.page - 1 }) });
            }}
          >
            ← Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page.page >= page.pageCount}
            onClick={() => {
              void navigate({ search: (prev) => ({ ...prev, page: page.page + 1 }) });
            }}
          >
            Next →
          </Button>
        </div>
      </footer>
      <p className="mt-5 border-t border-border pt-3 text-xs text-warning">
        ⚠ Synthetic prices and fictional companies. Not point-in-time. Snapshot {status.snapshotId}{" "}
        · {status.adjustmentMode}.
      </p>
    </main>
  );
}
