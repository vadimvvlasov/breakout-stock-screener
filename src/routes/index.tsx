import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import type { ReactElement } from "react";
import { z } from "zod";
import { STATE_HINTS, STATE_LABELS, fmt } from "@/components/screener/labels";
import { StateBadge } from "@/components/screener/StateBadge";
import type { CandidateState } from "@/lib/screener/types";
import { cn } from "@/lib/utils";
import { candidatesQuery, scanInfoQuery } from "@/services";

const FILTERS = ["active", "pre-breakout", "breakout-watch", "confirmed-breakout", "rejected", "all"] as const;
type Filter = (typeof FILTERS)[number];

const FILTER_LABELS: Record<Filter, string> = {
  active: "Кандидаты",
  "pre-breakout": STATE_LABELS["pre-breakout"],
  "breakout-watch": STATE_LABELS["breakout-watch"],
  "confirmed-breakout": STATE_LABELS["confirmed-breakout"],
  rejected: STATE_LABELS.rejected,
  all: "Все",
};

const searchSchema = z.object({ state: fallback(z.string(), "active").default("active") });

const toFilter = (v: string): Filter => FILTERS.find((f) => f === v) ?? "active";

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Скринер акций перед пробоем вверх" },
      { name: "description", content: "Акции США, формирующие базу продолжения тренда до подтверждённого пробоя." },
      { property: "og:title", content: "Скринер акций перед пробоем вверх" },
      { property: "og:description", content: "Акции США, формирующие базу продолжения тренда до подтверждённого пробоя." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(scanInfoQuery),
      context.queryClient.ensureQueryData(candidatesQuery),
    ]);
  },
  component: Index,
});

const matches = (filter: Filter, state: CandidateState): boolean => {
  if (filter === "all") {
    return true;
  }
  if (filter === "active") {
    return state !== "rejected";
  }
  return filter === state;
};

function Index(): ReactElement {
  const filter = toFilter(Route.useSearch().state);
  const { data: info } = useSuspenseQuery(scanInfoQuery);
  const { data: list } = useSuspenseQuery(candidatesQuery);
  const rows = list.filter((c) => matches(filter, c.analysis.state));
  const active = info.universeSize - info.counts.rejected;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <header className="flex flex-col gap-4 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            NYSE · NASDAQ · Weekly
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Скринер акций перед пробоем вверх
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Лидеры с предшествующим импульсом, плоским сопротивлением, повышающимися минимумами и
            сохранённой относительной силой к SPY, сектору и отрасли.
          </p>
        </div>
        <dl className="shrink-0 font-mono text-sm">
          <div className="flex gap-2">
            <dt className="text-muted-foreground">Скан:</dt>
            <dd>{info.scanDate}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-muted-foreground">Источник:</dt>
            <dd>{info.dataSource}</dd>
          </div>
        </dl>
      </header>

      <section className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Проверено акций" value={info.universeSize} />
        <Stat label="Pre-breakout" value={info.counts["pre-breakout"]} tone="text-primary" />
        <Stat label="Breakout watch" value={info.counts["breakout-watch"]} tone="text-info" />
        <Stat label="Confirmed" value={info.counts["confirmed-breakout"]} tone="text-success" />
      </section>

      <nav className="mt-8 flex flex-wrap gap-2" aria-label="Фильтр по состоянию">
        {FILTERS.map((f) => (
          <Link
            key={f}
            to="/"
            search={{ state: f }}
            className={cn(
              "rounded-sm border px-3 py-1.5 text-sm transition-colors",
              f === filter
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {FILTER_LABELS[f]}
            {f === "active" ? ` · ${active}` : ""}
          </Link>
        ))}
      </nav>
      {filter !== "active" && filter !== "all" && (
        <p className="mt-3 text-sm text-muted-foreground">{STATE_HINTS[filter]}</p>
      )}

      <div className="mt-6 overflow-x-auto rounded-md border border-border bg-card">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Тикер</th>
              <th className="px-4 py-3 font-medium">Состояние</th>
              <th className="px-4 py-3 text-right font-medium">Рейтинг</th>
              <th className="px-4 py-3 text-right font-medium">Цена</th>
              <th className="px-4 py-3 text-right font-medium">До сопр.</th>
              <th className="px-4 py-3 text-right font-medium">База, нед.</th>
              <th className="px-4 py-3 text-right font-medium">Глубина</th>
              <th className="px-4 py-3 text-right font-medium">Касаний</th>
              <th className="px-4 py-3 font-medium">Сектор</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const a = c.analysis;
              return (
                <tr key={c.info.ticker} className="border-b border-border/60 last:border-0 hover:bg-accent/40">
                  <td className="px-4 py-3">
                    <Link
                      to="/stock/$ticker"
                      params={{ ticker: c.info.ticker }}
                      className="font-mono font-semibold text-foreground hover:text-primary"
                    >
                      {c.info.ticker}
                    </Link>
                    <div className="max-w-[14rem] truncate text-xs text-muted-foreground">{c.info.name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StateBadge state={a.state} />
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold">
                    {a.state === "rejected" ? "—" : a.score.total.toFixed(1)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">${c.lastDailyClose.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-mono">{fmt(a.distanceToResistancePct, 1, "%")}</td>
                  <td className="px-4 py-3 text-right font-mono">{a.base?.weeks ?? "—"}</td>
                  <td className="px-4 py-3 text-right font-mono">{fmt(a.base?.depthPct ?? null, 1, "%")}</td>
                  <td className="px-4 py-3 text-right font-mono">{a.base?.touches ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.info.sector}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                  Нет акций в этом состоянии.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Демо-данные: вымышленные компании и сгенерированные котировки. Не является инвестиционной рекомендацией.
      </p>
    </main>
  );
}

function Stat({ label, value, tone = "text-foreground" }: { label: string; value: number; tone?: string }): ReactElement {
  return (
    <div className="rounded-md border border-border bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("mt-1 font-mono text-2xl font-semibold", tone)}>{value}</div>
    </div>
  );
}
