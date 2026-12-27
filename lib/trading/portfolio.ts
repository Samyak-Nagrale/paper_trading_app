import Decimal from "decimal.js";

import { istDate } from "@/lib/market/hours";
import type { Exchange, Quote } from "@/lib/market/types";
import { OPENING_BALANCE, type OrderSide } from "./rules";

// Portfolio arithmetic with no database or network.

type Holding = {
  symbol: string;
  companyName: string;
  exchange: Exchange;
  quantity: number;
  avgPrice: string;
};
type HoldingOrder = {
  symbol: string;
  exchange: Exchange;
  side: OrderSide;
  quantity: number;
  price: string;
  createdAt: Date;
};
type LatestPrice = Pick<Quote, "price" | "previousClose"> & {
  asOf: string | null;
};

const percentOf = (part: Decimal, whole: Decimal) =>
  whole.isZero() ? null : part.div(whole).times(100);

/**
 * What the shares held now gained in the latest session. Shares bought during
 * the session count from their buying price, the rest from the previous close.
 * Sales are taken to come from the oldest shares first.
 */
export function dayChange(
  holding: Holding,
  latest: LatestPrice,
  orders: HoldingOrder[],
): Decimal | null {
  if (!latest.previousClose || !latest.asOf) return null;

  const session = istDate(new Date(latest.asOf));
  let bought = 0;
  let sold = 0;
  let spent = new Decimal(0);
  for (const order of orders) {
    if (
      order.symbol !== holding.symbol ||
      order.exchange !== holding.exchange ||
      istDate(order.createdAt) < session
    ) {
      continue;
    }
    if (order.side === "BUY") {
      bought += order.quantity;
      spent = spent.plus(new Decimal(order.price).times(order.quantity));
    } else {
      sold += order.quantity;
    }
  }

  const heldBefore = holding.quantity - bought + sold;
  const oldShares = Math.max(0, heldBefore - sold);
  const newShares = holding.quantity - oldShares;

  const price = new Decimal(latest.price);
  const fromOld = price.minus(latest.previousClose).times(oldShares);
  const fromNew =
    newShares > 0
      ? price.minus(spent.div(bought)).times(newShares)
      : new Decimal(0);
  return fromOld.plus(fromNew);
}

export type Position = Holding & {
  price: string | null;
  invested: string;
  value: string | null;
  profit: string | null;
  profitPercent: string | null;
  dayProfit: string | null;
};

export type Portfolio = {
  cash: string;
  invested: string;
  /** Null when at least one holding has no price right now. */
  value: string | null;
  /** Everything earned or lost since the account opened, sales included. */
  totalProfit: string | null;
  totalProfitPercent: string | null;
  /** Null when at least one holding's session change isn't known. */
  dayProfit: string | null;
  dayProfitPercent: string | null;
  positions: Position[];
};

export function buildPortfolio(
  cash: string,
  holdings: Holding[],
  recentOrders: HoldingOrder[],
  latestPrice: (symbol: string, exchange: Exchange) => LatestPrice | null,
): Portfolio {
  let invested = new Decimal(0);
  let value: Decimal | null = new Decimal(0);
  let dayProfit: Decimal | null = new Decimal(0);

  const positions: Position[] = [];
  for (const holding of holdings) {
    const cost = new Decimal(holding.avgPrice).times(holding.quantity);
    const latest = latestPrice(holding.symbol, holding.exchange);
    const worth = latest && new Decimal(latest.price).times(holding.quantity);
    const profit = worth && worth.minus(cost);
    const today = latest && dayChange(holding, latest, recentOrders);

    invested = invested.plus(cost);
    value = value && worth && value.plus(worth);
    dayProfit = dayProfit && today && dayProfit.plus(today);

    positions.push({
      ...holding,
      price: latest?.price ?? null,
      invested: cost.toFixed(2),
      value: worth?.toFixed(2) ?? null,
      profit: profit?.toFixed(2) ?? null,
      profitPercent: (profit && percentOf(profit, cost))?.toFixed(2) ?? null,
      dayProfit: today?.toFixed(2) ?? null,
    });
  }

  // Nothing is ever deposited or withdrawn, so this covers past sales too
  const totalProfit = value && value.plus(cash).minus(OPENING_BALANCE);
  const startOfDay = value && dayProfit && value.minus(dayProfit);

  return {
    cash,
    invested: invested.toFixed(2),
    value: value?.toFixed(2) ?? null,
    totalProfit: totalProfit?.toFixed(2) ?? null,
    totalProfitPercent:
      (totalProfit && percentOf(totalProfit, new Decimal(OPENING_BALANCE)))
        ?.toFixed(2) ?? null,
    dayProfit: dayProfit?.toFixed(2) ?? null,
    dayProfitPercent:
      (dayProfit && startOfDay && percentOf(dayProfit, startOfDay))
        ?.toFixed(2) ?? null,
    positions,
  };
}
