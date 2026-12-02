import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound } from '@tanstack/react-router';
import type { ErrorComponentProps } from '@tanstack/react-router';
import type { ReactElement, ReactNode } from "react";
import { PriceChart } from "@/components/screener/PriceChart";
import { RsChart } from "@/components/screener/RsChart";
import { ScoreBreakdown } from "@/components/screener/ScoreBreakdown";
import { STATE_HINTS, fmt } from "@/components/screener/labels";
import { StateBadge } from "@/components/screener/StateBadge";
import { candidateQuery } from "@/services";

export const Route = createFileRoute("/stock/$ticker")({
  loader: async ({ context, params }) => {
    const detail = await context.queryClient.ensureQueryData(candidateQuery(params.ticker));
    if (detail === null) {
      throw notFound();
    }
    return { ticker: detail.info.ticker, name: detail.info.name };
  },
  head: ({ loaderData }) => {
    const title =
      loaderData === undefined ? "Акция — скринер пробоя" : `${loaderData.ticker} — ${loaderData.name} · скринер пробоя`;
    const description = "Разбор базы, относительной силы и рейтинга кандидата на пробой вверх.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: StockPage,
  errorComponent: StockError,
  notFoundComponent: StockNotFound,
});

function StockPage(): ReactElement {
  const { ticker } = Route.useParams();
  const { data } = useSuspenseQuery(candidateQuery(ticker));
  if (data === null) {
    return <StockNotFound />;
  }
  const a = data.analysis;
  const closes = data.weekly.map((b) => b.close);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link to="/" search={{ state: "active" }} className="text-sm text-muted-foreground hover:text-primary">
        ← Все кандидаты
      </Link>
      <header className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-b border-border pb-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-4xl font-semibold">{data.info.ticker}</h1>
            <StateBadge state={a.state} />
          </div>
          <p className="mt-1 truncate text-muted-foreground">
            {data.info.name} · {data.info.exchange} · {data.info.sector} / {data.info.industry}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{STATE_HINTS[a.state]}</p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xs text-muted-foreground">Рейтинг</div>
          <div className="font-mono text-4xl font-semibold text-primary">
            {a.state === "rejected" ? "—" : a.score.total.toFixed(1)}
          </div>
        </div>
      </header>

      {a.failedFilters.length > 0 && (
        <section className="mt-6 rounded-md border border-destructive/40 bg-destructive/10 p-4">
          <h2 className="text-sm font-semibold text-destructive">Не прошла обязательные фильтры</h2>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {a.failedFilters.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Недельный график · затемнена база">
          <PriceChart bars={data.weekly} resistance={a.base?.resistance ?? null} baseStartIndex={a.base?.startIndex ?? null} />
        </Panel>
        <Panel title="Рейтинг, 100 баллов">
          {a.state === "rejected" && a.base === null ? (
            <p className="text-sm text-muted-foreground">Рейтинг не рассчитан.</p>
          ) : (
            <ScoreBreakdown score={a.score} />
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Panel title="База">
          <Metrics
            items={[
              ["Длительность", a.base === null ? "—" : `${a.base.weeks} нед.`],
              ["Глубина", fmt(a.base?.depthPct ?? null, 1, "%")],
              ["Сопротивление", fmt(a.base?.resistance ?? null, 2)],
              ["Касаний", String(a.base?.touches ?? "—")],
              ["Swing Lows", String(a.base?.swingLows ?? "—")],
              ["Повышающихся минимумов", a.base === null ? "—" : `${Math.round(a.base.higherLowsRatio * 100)}%`],
            ]}
          />
        </Panel>
        <Panel title="Цена и волатильность">
          <Metrics
            items={[
              ["Дневное закрытие", `$${data.lastDailyClose.toFixed(2)}`],
              ["Положение в базе", fmt(a.position === null ? null : a.position * 100, 0, "%")],
              ["До сопротивления", fmt(a.distanceToResistancePct, 1, "%")],
              ["Weekly ATR(14)", fmt(a.weeklyAtr, 2)],
              ["Сжатие ATR%", fmt(a.atrCompressionPct, 1, "%")],
              [
                "Коррекция SPY",
                a.correction === null
                  ? "не было"
                  : `−${a.correction.benchmarkDropPct.toFixed(1)}% / акция −${a.correction.stockDropPct.toFixed(1)}%`,
              ],
            ]}
          />
        </Panel>
        <Panel title="Относительная сила">
          <ul className="space-y-2 text-sm">
            {a.relativeStrength.map((rs) => (
              <li key={rs.benchmark} className="flex items-center justify-between gap-2">
                <span className="font-mono">/ {rs.benchmark}</span>
                <span className={rs.passes ? "font-mono text-success" : "font-mono text-destructive"}>
                  −{rs.distanceFromHighPct.toFixed(1)}% от макс. · {rs.slope >= 0 ? "наклон ↑" : "наклон ↓"}
                </span>
              </li>
            ))}
            {!a.industryCompared && (
              <li className="text-xs text-muted-foreground">Отраслевой ETF не задан — сравнение пропущено.</li>
            )}
          </ul>
        </Panel>
      </div>

      <div className="mt-6">
        <Panel title="log(Stock / ETF) · 52 недели">
          <RsChart stock={closes} benchmarks={data.benchmarkCloses} />
        </Panel>
      </div>
    </main>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <section className="rounded-md border border-border bg-card p-4">
      <h2 className="mb-4 font-mono text-xs uppercase tracking-wider text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Metrics({ items }: { items: Array<[string, string]> }): ReactElement {
  return (
    <dl className="space-y-2 text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right font-mono">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function StockNotFound(): ReactElement {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Тикер не найден</h1>
      <Link to="/" search={{ state: "active" }} className="mt-4 inline-block text-primary">
        ← К списку
      </Link>
    </main>
  );
}

function StockError({ error }: ErrorComponentProps): ReactElement {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Не удалось загрузить данные</h1>
      <p className="mt-2 text-muted-foreground">{error.message}</p>
    </main>
  );
}
