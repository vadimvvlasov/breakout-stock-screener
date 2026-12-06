import type { ReactElement } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function LoadError({ reset }: ErrorComponentProps): ReactElement {
  const router = useRouter();
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-xl font-semibold">Data could not be loaded</h1>
      <p className="mt-2 text-muted-foreground">The service did not return a result.</p>
      <Button
        className="mt-4"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </main>
  );
}
export function MissingPage(): ReactElement {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-xl font-semibold">Candidate not found</h1>
      <Link to="/" className="mt-4 inline-block text-primary">
        Return to Screener
      </Link>
    </main>
  );
}
