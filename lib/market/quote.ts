import Decimal from "decimal.js";

import type { Quote } from "./types";

/** Change since the previous close. Null fields when that close isn't known. */
export function quoteChange({ price, previousClose }: Quote) {
  if (!previousClose) return { amount: null, percent: null };
  const amount = new Decimal(price).minus(previousClose);
  return {
    amount: amount.toFixed(2),
    percent: amount.div(previousClose).times(100).toFixed(2),
  };
}
