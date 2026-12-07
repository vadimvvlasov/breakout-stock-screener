import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { ProvenanceBadges } from "@/components/screener/ProvenanceBadges";
import { LoadError, MissingPage } from "@/components/screener/RouteStates";
import { PageSkeleton } from "@/components/screener/Skeletons";
import { STATE_LABELS } from "@/components/screener/labels";
import { StateBadge } from "@/components/screener/StateBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import type { CandidateListItem } from "@/lib/screener/types";
import { cn } from "@/lib/utils";
import { candidatesQuery, dataStatusQuery, latestRunQuery } from "@/services";
import type { SortKey } from "@/services";

export const Route = createFileRoute("/")({
  validateSearch: viewSchema,
  loaderDeps: ({ search }) => toCandidateQuery(search),
  loader: async ({ context, deps }) => {
    const run = await context.queryClient.ensureQueryData(latestRunQuery);
    await Promise.all([
      context.queryClient.ensureQueryData(dataStatusQuery),
      context.queryClient.ensureQueryData(candidatesQuery(run.run_id, deps)),
    ]);
  },
  head: () =>
    pageHead(
      "Screener",
      "US stock candidates, base structure, relative strength and transparent quality ratings.",
    ),
  component: Index,
  pendingComponent: () => <PageSkeleton label="Loading screener" />,
  errorComponent: LoadError,
  notFoundComponent: MissingPage,
});

interface Column {
  label: string;
  key: string;
  sort?: SortKey;
  numeric?: boolean;
  value: (item: CandidateListItem) => string;
}
const OVERVIEW: Array<Column> = [
  { key: "exchange", label: "Exchange", value: (item) => item.exchange },
  {
    key: "price",
    label: "Price",
    numeric: true,
    value: (item) => formatPrice(item.close),
  },
  {
    key: "dollarVolume",
    label: "Avg $ volume",
    sort: "dollar_volume_20d",
    numeric: true,
    value: (item) => formatCompactDollars(item.dollar_volume_20d),
  },
  {
    key: "score",
    label: "Quality",
    sort: "score",
    numeric: true,
    value: (item) => formatNumber(item.score_total),
  },
  {
    key: "baseWeeks",
    label: "Base · wk",
    sort: "base_weeks",
    numeric: true,
    value: (item) => formatInt(item.base_weeks),
  },
  {
    key: "position",
    label: "Position",
    sort: "position",
    numeric: true,
    value: (item) => formatPct(item.position, 0),
  },
  {
    key: "distance",
    label: "To resistance",
    sort: "distance_to_resistance",
    numeric: true,
    value: (item) => formatPct(item.distance_to_resistance),
  },
];
const BASE: Array<Column> = [
  {
    key: "resistance",
    label: "Resistance",
    numeric: true,
    value: (item) => formatPrice(item.resistance),
  },
  {
    key: "depth",
    label: "Depth",
    sort: "base_depth",
    numeric: true,
    value: (item) => formatPct(item.base_depth),
  },
  ...OVERVIEW.slice(4),
];
const COLUMNS: Record<string, Array<Column>> = { overview: OVERVIEW, base: BASE };

function Index(): ReactElement {
  const view = Route.useSearch();
  const navigate = Route.useNavigate();
  const query = toCandidateQuery(view);
  const client = useQueryClient();
  const { data: run, isFetching: runFetching } = useSuspenseQuery(latestRunQuery);
  const { data: status } = useSuspenseQuery(dataStatusQuery);
  const { data: result, isFetching: listFetching } = useSuspenseQuery(
    candidatesQuery(run.run_id, query),
  );
  const [term, setTerm] = useState(view.q ?? "");
  const refreshing = runFetching || listFetching;
  useEffect(() => {
    setTerm(view.q ?? "");
  }, [view.q]);
  useEffect(() => {
    if (term === (view.q ?? "")) {
      return () => {};
    }
    const timer = window.setTimeout(() => {
      void navigate({
        search: (previous) => ({
          ...previous,
          q: term,
          cursor: undefined,
          cursor_stack: undefined,
        }),
        replace: true,
      });
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [term, view.q, navigate]);

  const columns = COLUMNS[view.preset ?? "overview"] ?? OVERVIEW;
  const hidden = view.hidden?.split(",").filter((key) => key !== "") ?? [];
  const shown = columns.filter((column) => !hidden.includes(column.key));
  const cell = view.density === "comfortable" ? "px-3 py-4" : "px-3 py-2";
  const selectedStates = query.state.length === 0 ? STATES : query.state;
  const selectedRunTotal = selectedStates.reduce(
    (sum, state) => sum + (run.counts_by_state[state] ?? 0),
    0,
  );
  const cursorStack = view.cursor_stack ?? [];
  const resetCursor = (updates: Record<string, string | number | undefined>): void => {
    void navigate({
      search: (previous) => ({
        ...previous,
        ...updates,
        cursor: undefined,
        cursor_stack: undefined,
      }),
    });
  };
  const sortColumn = (key: SortKey): void => {
    resetCursor({
      sort: key,
      dir: query.sort_by === key && query.sort_order === "desc" ? "asc" : "desc",
    });
  };
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-xs font-medium text-muted-foreground">US EQUITIES · {run.run_id}</p>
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
            void client.invalidateQueries(latestRunQuery);
            void client.invalidateQueries(dataStatusQuery);
          }}
        >
          ↻ Refresh
        </Button>
      </header>
      <p className="mt-2 min-h-5 text-xs text-muted-foreground" role="status" aria-live="polite">
        {refreshing ? "Refreshing; current results remain visible…" : `Run completed ${run.created_at}`}
      </p>
      {status.warnings.length > 0 && (
        <div className="mt-2 border-y border-warning py-2 text-xs text-warning" role="status">
          <strong>Partial / stale data:</strong> {status.warnings.join(" ")}
        </div>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-4 border-b border-border pb-5 sm:grid-cols-4">
        {[
          { label: "Evaluated", value: run.evaluated },
          { label: "Pre-breakout", value: run.counts_by_state.pre_breakout },
          { label: "Breakout watch", value: run.counts_by_state.breakout_watch },
          { label: "Confirmed breakout", value: run.counts_by_state.confirmed_breakout },
        ].map((item) => (
          <div key={item.label}>
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 text-xl font-semibold">{item.value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-1" aria-label="Candidate status filters">
        {["active", ...STATES, "all"].map((state) => (
          <Button
            key={state}
            size="sm"
            variant={(view.state ?? "active") === state ? "secondary" : "ghost"}
            aria-pressed={(view.state ?? "active") === state}
            onClick={() => {
              resetCursor({ state });
            }}
          >
            {state === "active"
              ? "Candidates"
              : state === "all"
                ? "All"
                : STATE_LABELS[STATES.find((value) => value === state) ?? "not_candidate"]}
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
            onChange={(event) => {
              setTerm(event.target.value);
            }}
          />
        </label>
        <label className="text-xs font-medium">
          Sector
          <select
            aria-label="Sector"
            className="control mt-1"
            value={view.sector ?? ""}
            onChange={(event) => {
              resetCursor({ sector: event.target.value });
            }}
          >
            <option value="">All sectors</option>
            {run.facets.sectors.map((sector) => (
              <option key={sector.key} value={sector.label}>
                {sector.label} ({sector.count})
              </option>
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
            onChange={(event) => {
              resetCursor({ minScore: Number(event.target.value) });
            }}
          />
        </label>
        <label className="text-xs font-medium">
          View
          <select
            aria-label="View"
            className="control mt-1"
            value={view.preset ?? "overview"}
            onChange={(event) => {
              resetCursor({ preset: event.target.value, hidden: "" });
            }}
          >
            {PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {preset === "base" ? "Base Structure" : "Overview"}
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
            onChange={(event) => {
              void navigate({
                search: (previous) => ({ ...previous, density: event.target.value }),
              });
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
            {columns.map((column) => (
              <label key={column.key} className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  checked={!hidden.includes(column.key)}
                  onChange={(event) => {
                    const values = event.target.checked
                      ? hidden.filter((key) => key !== column.key)
                      : [...hidden, column.key];
                    void navigate({
                      search: (previous) => ({ ...previous, hidden: values.join(",") }),
                    });
                  }}
                />
                {column.label}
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
        {result.items.length} rows · {selectedRunTotal} in selected states for this run · Sorted by{" "}
        {query.sort_by} {query.sort_order === "desc" ? "↓" : "↑"}
        {query.q === "" ? "" : ` · Search: ${query.q}`}
        {query.sector === "" ? "" : ` · Sector: ${query.sector}`}
        {query.min_score > 0 ? ` · Quality ≥ ${query.min_score}` : ""}
      </p>
      <div className="hidden max-h-[660px] overflow-auto border-y border-border md:block">
        <table className="w-full whitespace-nowrap text-sm">
          <caption className="sr-only">
            Candidate results for run {run.run_id}, snapshot {run.provenance.snapshot_id}
          </caption>
          <thead className="sticky top-0 z-20 bg-muted text-xs">
            <tr>
              <th
                className={cn("sticky left-0 z-20 min-w-44 bg-muted text-left", cell)}
                aria-sort={
                  query.sort_by === "ticker"
                    ? query.sort_order === "asc"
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
                  Ticker {query.sort_by === "ticker" ? (query.sort_order === "asc" ? "↑" : "↓") : "↕"}
                </Button>
              </th>
              <th className={cn("text-left", cell)}>Status</th>
              {shown.map((column) => (
                <th
                  key={column.key}
                  className={cn(column.numeric === true ? "text-right" : "text-left", cell)}
                  aria-sort={
                    column.sort !== undefined && query.sort_by === column.sort
                      ? query.sort_order === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  {column.sort === undefined ? (
                    column.label
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (column.sort !== undefined) {
                          sortColumn(column.sort);
                        }
                      }}
                    >
                      {column.label}{" "}
                      {query.sort_by === column.sort
                        ? query.sort_order === "asc"
                          ? "↑"
                          : "↓"
                        : "↕"}
                    </Button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.items.map((item) => (
              <tr
                key={item.candidate_id}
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
                    to="/candidate/$candidateId"
                    params={{ candidateId: item.candidate_id }}
                    search={{ ...view, run_id: run.run_id }}
                    className="font-semibold text-primary"
                  >
                    {item.ticker}
                  </Link>
                  <div className="max-w-48 truncate text-xs text-muted-foreground" title={item.name}>
                    {item.name}
                  </div>
                </th>
                <td className={cell}>
                  <StateBadge state={item.state} />
                </td>
                {shown.map((column) => (
                  <td
                    key={column.key}
                    className={cn(column.numeric === true ? "text-right" : "text-left", cell)}
                    title={
                      column.key === "dollarVolume"
                        ? formatExactDollars(item.dollar_volume_20d)
                        : undefined
                    }
                  >
                    {column.value(item)}
                  </td>
                ))}
              </tr>
            ))}
            {result.items.length === 0 && (
              <tr>
                <td className="py-14 text-center text-muted-foreground" colSpan={shown.length + 2}>
                  No candidates match these filters. Clear filters to view the universe.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {result.items.map((item) => (
          <article key={item.candidate_id} className="border-y border-border py-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link
                  to="/candidate/$candidateId"
                  params={{ candidateId: item.candidate_id }}
                  search={{ ...view, run_id: run.run_id }}
                  className="font-semibold text-primary"
                >
                  {item.ticker}
                </Link>
                <p className="text-sm">{item.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.exchange}</p>
              </div>
              <StateBadge state={item.state} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              {OVERVIEW.slice(1).map((column) => (
                <div key={column.key}>
                  <dt className="text-xs text-muted-foreground">{column.label}</dt>
                  <dd className="mt-0.5">{column.value(item)}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
        {result.items.length === 0 && (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No candidates match these filters.
          </p>
        )}
      </div>
      <footer className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{result.page.limit} rows per page · cursor pagination</span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={cursorStack.length === 0}
            onClick={() => {
              const target = cursorStack.at(-1) ?? "";
              void navigate({
                search: (previous) => ({
                  ...previous,
                  cursor: target === "" ? undefined : target,
                  cursor_stack: cursorStack.slice(0, -1),
                }),
              });
            }}
          >
            ← Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!result.page.has_more || result.page.next_cursor === null}
            onClick={() => {
              if (result.page.next_cursor !== null) {
                void navigate({
                  search: (previous) => ({
                    ...previous,
                    cursor: result.page.next_cursor ?? undefined,
                    cursor_stack: [...cursorStack, view.cursor ?? ""],
                  }),
                });
              }
            }}
          >
            Next →
          </Button>
        </div>
      </footer>
      <div className="mt-5 border-t border-border pt-3">
        <ProvenanceBadges provenance={run.provenance} />
        <p className="mt-2 text-xs text-muted-foreground">
          Snapshot {run.provenance.snapshot_id} · {run.provenance.adjustment_mode} · Data through{" "}
          {run.provenance.data_through}
        </p>
      </div>
    </main>
  );
}
