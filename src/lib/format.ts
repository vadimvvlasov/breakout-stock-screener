// Shared presentation formatters. Unknown values render as "—", never 0.
export const UNKNOWN = "—";

export function formatPrice(v: number | null): string {
  return v === null ? UNKNOWN : `$${v.toFixed(2)}`;
}

// API ratios are decimal fractions: 0.25 is rendered as 25%.
export function formatPct(v: number | null, digits = 1): string {
  return v === null ? UNKNOWN : `${(v * 100).toFixed(digits)}%`;
}

export function formatNumber(v: number | null, digits = 1): string {
  return v === null ? UNKNOWN : v.toFixed(digits);
}

export function formatInt(v: number | null): string {
  return v === null ? UNKNOWN : String(Math.round(v));
}

export function formatCompactDollars(v: number | null): string {
  if (v === null) {
    return UNKNOWN;
  }
  if (Math.abs(v) >= 1e9) {
    return `$${(v / 1e9).toFixed(1)}B`;
  }
  if (Math.abs(v) >= 1e6) {
    return `$${(v / 1e6).toFixed(1)}M`;
  }
  if (Math.abs(v) >= 1e3) {
    return `$${(v / 1e3).toFixed(1)}K`;
  }
  return `$${v.toFixed(0)}`;
}

export function formatExactDollars(v: number | null): string {
  return v === null ? UNKNOWN : `$${Math.round(v).toLocaleString("en-US")}`;
}

export function formatVolume(v: number | null): string {
  if (v === null) {
    return UNKNOWN;
  }
  if (v >= 1e6) {
    return `${(v / 1e6).toFixed(2)}M`;
  }
  if (v >= 1e3) {
    return `${(v / 1e3).toFixed(1)}K`;
  }
  return String(Math.round(v));
}
