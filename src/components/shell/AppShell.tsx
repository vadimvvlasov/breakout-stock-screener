import { useQuery } from "@tanstack/react-query";
import { ClientOnly, Link } from "@tanstack/react-router";
import type { ReactElement, ReactNode } from "react";
import { useTheme } from "./theme";
import { dataStatusQuery } from "@/services";

const NAV = [
  { to: "/", label: "Screener" },
  { to: "/backtests", label: "Backtests" },
  { to: "/optimization", label: "Optimization" },
  { to: "/data-health", label: "Data Health" },
  { to: "/settings", label: "Settings" },
] as const;

function DataStatusIndicator(): ReactElement {
  const { data } = useQuery(dataStatusQuery);
  if (data === undefined) {
    return <span className="text-xs text-muted-foreground">Loading data status…</span>;
  }
  return (
    <Link
      to="/data-health"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-sm border border-border px-2 py-1 text-xs hover:bg-accent"
      aria-label={`Data status: as of ${data.asOf}, ${data.provider}, snapshot ${data.snapshotId}. Open Data Health.`}
    >
      {data.synthetic && (
        <span className="rounded-sm border border-warning px-1 font-semibold uppercase text-warning">
          ⚠ Synthetic
        </span>
      )}
      <span>As of {data.asOf}</span>
      <span className="text-muted-foreground">{data.snapshotId}</span>
      <span className="text-muted-foreground">Not PIT</span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }): ReactElement {
  useTheme();
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
        Skip to content
      </a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2">
          <div className="flex flex-wrap items-center gap-6">
            <span className="text-sm font-semibold">Pre-breakout Screener</span>
            <nav aria-label="Primary">
              <ul className="flex flex-wrap gap-1">
                {NAV.map((n) => (
                  <li key={n.to}>
                    <Link
                      to={n.to}
                      activeOptions={{ exact: n.to === "/", includeSearch: false }}
                      className="rounded-sm px-2 py-1 text-sm text-muted-foreground hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-foreground"
                    >
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <ClientOnly
            fallback={<span className="text-xs text-muted-foreground">Loading data status…</span>}
          >
            <DataStatusIndicator />
          </ClientOnly>
        </div>
      </header>
      <div id="main">{children}</div>
    </div>
  );
}
