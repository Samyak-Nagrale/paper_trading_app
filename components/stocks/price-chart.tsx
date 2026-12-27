"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";

import { apiErrorMessage, fetchHistory } from "@/lib/api";
import { formatCompact, formatDate, formatRupees } from "@/lib/format";
import {
  CHART_RANGES,
  RANGE_LABELS,
  type ChartRange,
} from "@/lib/market/ranges";
import type { DailyClose, PriceHistory } from "@/lib/market/types";
import { cn } from "@/lib/utils";
import { PriceChange } from "./price-change";

const START_RANGE: ChartRange = "1M";

const rangeButton =
  "rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none aria-pressed:bg-muted aria-pressed:text-foreground disabled:pointer-events-none disabled:opacity-50";

function formatTick(date: string, range: ChartRange) {
  return new Date(date).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    ...(range === "1W" || range === "1M" || range === "3M"
      ? { day: "numeric", month: "short" }
      : { month: "short", year: "2-digit" }),
  });
}

function ChartTooltip({ active, payload }: TooltipContentProps) {
  const point = payload?.[0]?.payload as DailyClose | undefined;
  if (!active || !point) return null;

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md">
      <p className="font-semibold tabular-nums">{formatRupees(point.close)}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {formatDate(point.date)}
      </p>
      {point.volume !== null && (
        <p className="text-xs text-muted-foreground">
          Volume {formatCompact(point.volume)}
        </p>
      )}
    </div>
  );
}

function Chart({ points, range }: { points: DailyClose[]; range: ChartRange }) {
  const change = points[points.length - 1].close - points[0].close;
  const color = change < 0 ? "var(--loss)" : "var(--gain)";

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={points}
        margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="date"
          tickFormatter={(date: string) => formatTick(date, range)}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          minTickGap={48}
          tickMargin={8}
        />
        <YAxis
          orientation="right"
          domain={["auto", "auto"]}
          tickFormatter={(price: number) => price.toLocaleString("en-IN")}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          width={60}
        />
        <Tooltip
          content={ChartTooltip}
          cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
          isAnimationActive={false}
        />
        <Area
          dataKey="close"
          type="linear"
          stroke={color}
          strokeWidth={2}
          fill={color}
          fillOpacity={0.08}
          activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Closing prices with a choice of time range. */
export function PriceChart({
  symbol,
  initialHistory,
}: {
  symbol: string;
  /** The past month, or null if it couldn't be loaded with the page. */
  initialHistory: PriceHistory | null;
}) {
  const [range, setRange] = useState<ChartRange>(START_RANGE);
  const [loaded, setLoaded] = useState<
    Partial<Record<ChartRange, PriceHistory>>
  >(initialHistory ? { [START_RANGE]: initialHistory } : {});
  // While a new range loads, the previous one stays on screen
  const [shownRange, setShownRange] = useState<ChartRange>(START_RANGE);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const needsLoading = !loaded[range];
  useEffect(() => {
    if (!needsLoading) return;

    const controller = new AbortController();
    fetchHistory(symbol, range, controller.signal)
      .then((history) => {
        setLoaded((previous) => ({ ...previous, [range]: history }));
        setShownRange(range);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(apiErrorMessage(reason));
      });
    return () => controller.abort();
  }, [symbol, range, needsLoading, attempt]);

  const chooseRange = (next: ChartRange) => {
    setRange(next);
    setError(null);
    if (loaded[next]) setShownRange(next);
  };

  const history = loaded[shownRange];
  const points = history?.points ?? [];
  const first = points[0];
  const last = points.at(-1);
  const change = first && last ? last.close - first.close : null;

  return (
    <section
      aria-label="Price history"
      className="rounded-2xl border bg-card p-4 sm:p-6"
    >
      <div className="flex min-h-6 flex-wrap items-baseline gap-x-2 text-sm">
        {change !== null && !error && (
          <>
            <PriceChange
              amount={change}
              percent={(change / first.close) * 100}
              icon
              className="font-medium"
            />
            <span className="text-muted-foreground">
              {RANGE_LABELS[shownRange]}
            </span>
          </>
        )}
      </div>

      <div
        className={cn(
          "mt-4 h-64 transition-opacity sm:h-80",
          needsLoading && !error && "opacity-40",
        )}
        aria-busy={needsLoading && !error}
      >
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
            <p role="alert">{error}</p>
            <button
              type="button"
              className="font-medium text-gain underline-offset-4 hover:underline"
              onClick={() => {
                setError(null);
                setAttempt((count) => count + 1);
              }}
            >
              Try again
            </button>
          </div>
        ) : points.length > 1 ? (
          <Chart points={points} range={shownRange} />
        ) : (
          <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
            {needsLoading
              ? "Loading prices…"
              : "There’s no price history for this stock."}
          </p>
        )}
      </div>

      <div
        role="group"
        aria-label="Time range"
        className="mt-4 flex flex-wrap gap-1 border-t pt-4"
      >
        <button
          type="button"
          disabled
          aria-describedby="chart-note"
          className={cn(rangeButton, "line-through")}
        >
          1D
        </button>
        {CHART_RANGES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === range}
            className={rangeButton}
            onClick={() => chooseRange(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <p id="chart-note" className="mt-3 text-xs text-muted-foreground">
        {history?.weekly ? "Weekly" : "Daily"} closing prices
        {history?.exchange && ` on ${history.exchange}`}. 1D isn’t available because our data source has no prices from within the
        day.
      </p>
    </section>
  );
}
