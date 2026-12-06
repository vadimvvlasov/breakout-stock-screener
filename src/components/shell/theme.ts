import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "screener-theme";

function apply(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    const saved = window.localStorage.getItem(KEY);
    const initial: Theme =
      saved === "dark" ||
      (saved === null && window.matchMedia("(prefers-color-scheme: dark)").matches)
        ? "dark"
        : "light";
    setTheme(initial);
    apply(initial);
  }, []);
  const set = (t: Theme): void => {
    setTheme(t);
    apply(t);
    window.localStorage.setItem(KEY, t);
    window.dispatchEvent(new Event("screener-theme"));
  };
  return [theme, set];
}
