import type { Exchange } from "@/lib/market/types";
import type { db as appDb } from "@/src/prisma/db";
import { applyTrade, type OrderSide } from "./rules";

export type TradeRequest = {
  userId: string;
  idempotencyKey: string;
  symbol: string;
  companyName: string;
  exchange: Exchange;
  side: OrderSide;
  quantity: number;
  /** The market price, looked up by the server. */
  price: string;
};

/**
 * Settles a trade: cash, holding and order record change together or not at all.
 *
 * Locking the user's row makes trades from the same account run one after the
 * other, so two at once can't spend the same cash or sell the same shares.
 * Repeating a request with the same key returns the first order unchanged.
 */
export async function executeTrade(db: typeof appDb, request: TradeRequest) {
  const { userId, idempotencyKey, symbol, companyName, exchange } = request;
  const { side, quantity, price } = request;

  return db.transaction(async (tx) => {
    const { User, Order, Holding } = tx.orm.public;

    const user = await User.where({ id: userId }).forNoKeyUpdate().first();
    if (!user) throw new Error("Trade for a user that doesn't exist");

    const previous = await Order.where({ userId, idempotencyKey }).first();
    if (previous) return previous;

    const position = { userId, exchange, symbol };
    const holding = await Holding.where(position).first();
    const after = applyTrade(
      { cash: user.cash, holding },
      { side, quantity, price },
    );

    await User.where({ id: userId }).update({ cash: after.cash });

    if (!after.holding) {
      await Holding.where(position).delete();
    } else if (holding) {
      await Holding.where(position).update({ ...after.holding, companyName });
    } else {
      await Holding.create({ ...position, ...after.holding, companyName });
    }

    return Order.create({
      userId,
      idempotencyKey,
      symbol,
      companyName,
      exchange,
      side,
      quantity,
      price,
    });
  });
}
