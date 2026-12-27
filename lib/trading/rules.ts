import Decimal from "decimal.js";

// The rules of a trade, with no database or network. Money is always Decimal.

export const OPENING_BALANCE = "1000000";
export const MAX_ORDER_QUANTITY = 1_000_000;

export type OrderSide = "BUY" | "SELL";

export type TradeErrorCode =
  | "STOCK_NOT_FOUND"
  | "EXCHANGE_NOT_SUPPORTED"
  | "PRICE_TOO_OLD"
  | "INSUFFICIENT_FUNDS"
  | "INSUFFICIENT_HOLDINGS"
  | "HOLDING_TOO_LARGE";

/** `message` is always safe to show to users. */
export class TradeError extends Error {
  constructor(
    readonly code: TradeErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "TradeError";
  }
}

type Account = {
  cash: string;
  holding: { quantity: number; avgPrice: string } | null;
};
type Trade = { side: OrderSide; quantity: number; price: string };

const MAX_HOLDING = 2_147_483_647; // the column is a 32 bit integer

/** Works out the account after a trade, or throws a TradeError. */
export function applyTrade(account: Account, trade: Trade): Account {
  const { side, quantity, price } = trade;
  const total = new Decimal(price).times(quantity);
  const cash = new Decimal(account.cash);
  const held = account.holding?.quantity ?? 0;

  if (side === "BUY") {
    if (total.gt(cash)) {
      throw new TradeError(
        "INSUFFICIENT_FUNDS",
        "You don’t have enough cash for this order.",
      );
    }
    if (held + quantity > MAX_HOLDING) {
      throw new TradeError(
        "HOLDING_TOO_LARGE",
        "That’s more shares of one stock than an account can hold.",
      );
    }
    const cost = new Decimal(account.holding?.avgPrice ?? 0)
      .times(held)
      .plus(total);
    return {
      cash: cash.minus(total).toFixed(),
      holding: {
        quantity: held + quantity,
        avgPrice: cost.div(held + quantity).toDecimalPlaces(6).toFixed(),
      },
    };
  }

  if (quantity > held) {
    throw new TradeError(
      "INSUFFICIENT_HOLDINGS",
      held === 0
        ? "You don’t own this stock on this exchange."
        : `You only own ${held} ${held === 1 ? "share" : "shares"} on this exchange.`,
    );
  }
  return {
    cash: cash.plus(total).toFixed(),
    // Selling doesn't change what the remaining shares cost
    holding:
      quantity === held
        ? null
        : { quantity: held - quantity, avgPrice: account.holding!.avgPrice },
  };
}

/** How far the price may move between reviewing an order and confirming it. */
const PRICE_TOLERANCE = new Decimal("0.005");

export function priceMovedTooFar(reviewed: string, current: string) {
  return new Decimal(current)
    .minus(reviewed)
    .abs()
    .gt(new Decimal(reviewed).times(PRICE_TOLERANCE));
}

const MAX_PRICE_AGE_DAYS = 10;

/**
 * Suspended and rarely traded stocks keep showing an old last price. Ten days
 * covers any run of weekends and exchange holidays.
 */
export function isPriceTooOld(asOf: string | null, now = new Date()) {
  if (!asOf) return true;
  const age = now.getTime() - new Date(asOf).getTime();
  return age > MAX_PRICE_AGE_DAYS * 24 * 60 * 60 * 1000;
}
