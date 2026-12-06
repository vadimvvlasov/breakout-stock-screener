import { createFileRoute } from "@tanstack/react-router";
import type { ReactElement } from "react";
import { useTheme } from "@/components/shell/theme";
import { pageHead } from "@/lib/metadata";
export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Display preferences for the pre-breakout screener."),
  component: Settings,
});
function Settings(): ReactElement {
  const [theme, setTheme] = useTheme();
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <section className="mt-6 border-y border-border py-6">
        <h2 className="font-semibold">Appearance</h2>
        <fieldset className="mt-4">
          <legend className="text-sm text-muted-foreground">Theme</legend>
          <div className="mt-2 flex gap-5">
            {["light", "dark"].map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="theme"
                  value={t}
                  checked={theme === t}
                  onChange={() => {
                    setTheme(t === "dark" ? "dark" : "light");
                  }}
                />
                {t === "light" ? "Light" : "Dark"}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-3 text-xs text-muted-foreground">
          Saved on this device. Table density and views stay in the results URL.
        </p>
      </section>
    </main>
  );
}
