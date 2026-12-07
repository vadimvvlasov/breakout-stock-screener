import { z } from "zod";

export const candidateStateSchema = z.enum([
  "pre_breakout",
  "breakout_watch",
  "confirmed_breakout",
  "not_candidate",
]);
export const checkStatusSchema = z.enum(["passed", "failed", "unknown", "not_applicable"]);
export const groupStatusSchema = z.enum(["scored", "no_input", "redistributed"]);
export const benchmarkRoleSchema = z.enum(["spy", "sector", "industry"]);
export const benchmarkStatusSchema = z.enum(["ok", "unavailable", "invalid", "insufficient"]);

export const provenanceSchema = z.object({
  snapshot_id: z.string(),
  provider_id: z.string(),
  rule_version: z.string(),
  algorithm_commit: z.string(),
  as_of_date: z.string(),
  data_through: z.string(),
  adjustment_mode: z.enum([
    "provider_native",
    "split_adjusted",
    "split_and_dividend_adjusted",
  ]),
  data_kind: z.enum(["market", "synthetic"]),
  synthetic: z.boolean(),
  pit: z.object({ labels: z.array(z.string()), limitations: z.array(z.string()) }),
});

export const runSummarySchema = z.object({
  run_id: z.string(),
  job_id: z.string(),
  status: z.literal("succeeded"),
  as_of_date: z.string(),
  data_through: z.string(),
  created_at: z.string(),
  provenance: provenanceSchema,
  counts_by_state: z.record(candidateStateSchema, z.number()),
  evaluated: z.number(),
  facets: z.object({
    sectors: z.array(z.object({ key: z.string(), label: z.string(), count: z.number() })),
  }),
});

const nullableNumber = z.number().nullable();
export const candidateListItemSchema = z.object({
  candidate_id: z.string(),
  instrument_id: z.string(),
  ticker: z.string(),
  name: z.string(),
  exchange: z.string(),
  sector: z.string(),
  industry: z.string(),
  state: candidateStateSchema,
  mandatory_passed: z.boolean(),
  failed_check_ids: z.array(z.string()),
  score_total: nullableNumber,
  close: z.number(),
  close_date: z.string(),
  dollar_volume_20d: z.number(),
  base_weeks: nullableNumber,
  base_depth: nullableNumber,
  resistance: nullableNumber,
  distance_to_resistance: nullableNumber,
  position: nullableNumber,
});

export const mandatoryCheckSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: checkStatusSchema,
  reason: z.string(),
});

export const scoreGroupSchema = z.object({
  key: z.enum([
    "relative_strength",
    "base_structure",
    "price_position",
    "volume_behaviour",
    "volatility_pullback",
    "resilience",
  ]),
  label: z.string(),
  nominal_weight: z.number(),
  effective_weight: z.number(),
  points: z.number(),
  status: groupStatusSchema,
});

export const scoreSchema = z.object({
  total: nullableNumber,
  industry_absent: z.boolean(),
  groups: z.array(scoreGroupSchema).length(6),
});

export const relativeStrengthSchema = z.object({
  role: benchmarkRoleSchema,
  ticker: z.string().nullable(),
  status: benchmarkStatusSchema,
  mandatory: z.boolean(),
  return_6m: nullableNumber,
  return_12m: nullableNumber,
  margin_6m: nullableNumber,
  margin_12m: nullableNumber,
  rs_distance_from_high: nullableNumber,
  rs_slope: nullableNumber,
  passed: z.boolean().nullable(),
});

export const correctionSchema = z.object({
  peak_date: z.string(),
  trough_date: z.string(),
  status: z.string(),
  benchmark_drawdown: nullableNumber,
  stock_drawdown: nullableNumber,
  passed: z.boolean().nullable(),
});

export const candidateDetailSchema = candidateListItemSchema.extend({
  checks: z.array(mandatoryCheckSchema).length(9),
  score: scoreSchema,
  base: z
    .object({
      start_date: z.string(),
      end_date: z.string(),
      weeks: z.number(),
      depth: z.number(),
      resistance: z.number(),
      resistance_touches: z.number(),
      lowest_low: z.number(),
      frozen: z.boolean(),
    })
    .nullable(),
  rising_lows: z
    .object({ n_lows: z.number(), positive_share: z.number(), slope_atr: z.number() })
    .nullable(),
  price_position: z.object({
    position: nullableNumber,
    distance_to_resistance: nullableNumber,
    near_resistance: z.boolean().nullable(),
    above_resistance: z.boolean().nullable(),
  }),
  volatility: z
    .object({
      atr_pct_first_third: nullableNumber,
      atr_pct_last_third: nullableNumber,
      ratio: nullableNumber,
      contracted: z.boolean().nullable(),
    })
    .nullable(),
  pullbacks: z
    .object({
      n_pullbacks: z.number(),
      decreasing_share: nullableNumber,
      depths: z.array(z.number()),
    })
    .nullable(),
  volume: z
    .object({
      up_down_ratio: nullableNumber,
      declining_share: nullableNumber,
      mean_pullback_rel: nullableNumber,
      both_confirmed: z.boolean().nullable(),
    })
    .nullable(),
  relative_strength: z.array(relativeStrengthSchema).length(3),
  corrections: z.object({
    testable: z.boolean(),
    passed: z.boolean().nullable(),
    benchmarks: z.array(
      z.object({
        role: benchmarkRoleSchema,
        ticker: z.string(),
        status: z.string(),
        corrections: z.array(correctionSchema),
      }),
    ),
  }),
  provenance: provenanceSchema,
});

export const overlaysSchema = z.object({
  snapshot_id: z.string(),
  timeframe: z.literal("1w"),
  base: z
    .object({
      start_date: z.string(),
      end_date: z.string(),
      resistance: z.number(),
      lowest_low: z.number(),
    })
    .nullable(),
  resistance_touches: z.array(z.object({ date: z.string(), price: z.number() })),
  swing_points: z.array(
    z.object({
      kind: z.enum(["high", "low"]),
      price: z.number(),
      extreme_date: z.string(),
      confirmed_date: z.string(),
    }),
  ),
});

export const barSchema = z.object({
  date: z.string(),
  open: z.number(),
  high: z.number(),
  low: z.number(),
  close: z.number(),
  volume: z.number(),
});

export const dataStatusSchema = z.object({
  provenance: provenanceSchema,
  latest_ingestion_at: z.string(),
  universe_size: z.number(),
  bar_quality_counts: z.record(z.string(), z.number()),
  benchmarks: z.array(
    z.object({ ticker: z.string(), available: z.boolean(), weeks: z.number() }),
  ),
  warnings: z.array(z.string()),
});

export const candidatePageSchema = z.object({
  items: z.array(candidateListItemSchema),
  page: z.object({ limit: z.number(), next_cursor: z.string().nullable(), has_more: z.boolean() }),
});

export type CandidateState = z.infer<typeof candidateStateSchema>;
export type CheckStatus = z.infer<typeof checkStatusSchema>;
export type Provenance = z.infer<typeof provenanceSchema>;
export type RunSummary = z.infer<typeof runSummarySchema>;
export type CandidateListItem = z.infer<typeof candidateListItemSchema>;
export type CandidateDetail = z.infer<typeof candidateDetailSchema>;
export type MandatoryCheck = z.infer<typeof mandatoryCheckSchema>;
export type Score = z.infer<typeof scoreSchema>;
export type RelativeStrength = z.infer<typeof relativeStrengthSchema>;
export type Overlays = z.infer<typeof overlaysSchema>;
export type Bar = z.infer<typeof barSchema>;
export type DataStatus = z.infer<typeof dataStatusSchema>;
export type CandidatePage = z.infer<typeof candidatePageSchema>;
