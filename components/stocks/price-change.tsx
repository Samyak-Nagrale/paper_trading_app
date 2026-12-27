import Decimal from "decimal.js";
import { TrendingDown, TrendingUp } from "lucide-react";

import {
  formatSignedPercent,
  formatSignedRupees,
  NO_VALUE,
} from "@/lib/format";
import { cn } from "@/lib/utils";

type Value = string | number | null;

/** Text colour for a gain, a loss, or neither. */
export function changeColor(value: Value) {
  const amount = new Decimal(value ?? 0).toDecimalPlaces(2);
  if (amount.isZero()) return "text-muted-foreground";
  return amount.isPositive() ? "text-gain" : "text-loss";
}

/** A gain or loss in rupees and/or percent, told apart by sign, icon and colour. */
export function PriceChange({
  amount,
  percent,
  icon = false,
  className,
}: {
  amount?: Value;
  percent?: Value;
  icon?: boolean;
  className?: string;
}) {
  const basis = amount ?? percent ?? null;
  if (basis === null) {
    return (
      <span className={cn("text-muted-foreground", className)}>{NO_VALUE}</span>
    );
  }

  const color = changeColor(basis);
  const Icon = color === "text-gain" ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1 tabular-nums",
        color,
        className,
      )}
    >
      {icon && color !== "text-muted-foreground" && (
        <Icon className="size-4 shrink-0 self-center" aria-hidden />
      )}
      {amount != null && formatSignedRupees(amount)}
      {amount != null && percent != null
        ? ` (${formatSignedPercent(percent)})`
        : percent != null && formatSignedPercent(percent)}
    </span>
  );
}
