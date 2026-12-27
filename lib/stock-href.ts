import type { Exchange } from "@/lib/market/types";
import type { OrderSide } from "@/lib/trading/rules";

/** Link to a stock's page, optionally with the order form filled in. */
export function stockHref(
  id: string,
  order?: { side: OrderSide; exchange: Exchange },
) {
  const path = `/stocks/${encodeURIComponent(id)}`; // symbols like M&M
  if (!order) return path;
  return `${path}?side=${order.side.toLowerCase()}&exchange=${order.exchange}`;
}
