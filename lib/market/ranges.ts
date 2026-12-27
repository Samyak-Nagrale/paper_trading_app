import type { DailyClose, HistoryPeriod } from "./types";

// What the chart offers. IndianAPI has no intraday prices and only a few fixed
// periods, so the shorter ranges are cut out of the next longer one.
export const CHART_RANGES = ["1W", "1M", "3M", "6M", "1Y", "3Y", "5Y"] as const;
export type ChartRange = (typeof CHART_RANGES)[number];

export const RANGE_LABELS: Record<ChartRange, string> = {
  "1W": "past week",
  "1M": "past month",
  "3M": "past 3 months",
  "6M": "past 6 months",
  "1Y": "past year",
  "3Y": "past 3 years",
  "5Y": "past 5 years",
};

export const RANGE_PERIODS: Record<ChartRange, HistoryPeriod> = {
  "1W": "1m",
  "1M": "1m",
  "3M": "6m",
  "6M": "6m",
  "1Y": "1yr",
  "3Y": "3yr",
  "5Y": "5yr",
};

export function isChartRange(value: string | null): value is ChartRange {
  return CHART_RANGES.includes(value as ChartRange);
}

/** Keeps the part of a longer history that the range covers. */
export function sliceToRange(
  points: DailyClose[],
  range: ChartRange,
): DailyClose[] {
  const last = points.at(-1);
  if (!last || (range !== "1W" && range !== "3M")) return points;

  const start = new Date(`${last.date}T00:00:00Z`);
  if (range === "1W") start.setUTCDate(start.getUTCDate() - 7);
  else start.setUTCMonth(start.getUTCMonth() - 3);

  const from = start.toISOString().slice(0, 10);
  return points.filter(({ date }) => date >= from);
}
