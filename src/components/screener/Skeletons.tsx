import type { ReactElement } from "react";

export function PageSkeleton({ label }: { label: string }): ReactElement {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6" aria-busy="true" aria-label={label}>
      <div className="h-7 w-72 max-w-full rounded-sm bg-muted" />
      <div className="mt-3 h-4 w-96 max-w-full rounded-sm bg-muted" />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-14 rounded-sm bg-muted" />
        ))}
      </div>
      <div className="mt-8 space-y-2">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="h-12 rounded-sm bg-muted" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </main>
  );
}
