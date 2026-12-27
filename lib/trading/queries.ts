import "server-only";

import { getStock } from "@/lib/market";
import { istDate, startOfIstDay } from "@/lib/market/hours";
import { MarketDataError, type Stock } from "@/lib/market/types";
import { db } from "@/src/prisma/db";
import { buildPortfolio } from "./portfolio";
import type { OrderSide } from "./rules";

// Reads about one user's account. Always pass the signed in user's own id.

export async function getPortfolio(user: { id: string; cash: string }) {
  const holdings = await db.orm.public.Holding.where({ userId: user.id })
    .orderBy((holding) => holding.companyName.asc())
    .all();

  // One stock can be held on both exchanges, but only needs one lookup
  const symbols = [...new Set(holdings.map(({ symbol }) => symbol))];
  const stocks = new Map<string, Stock>();
  await Promise.all(
    symbols.map(async (symbol) => {
      try {
        const stock = await getStock(symbol);
        if (stock?.symbol === symbol) stocks.set(symbol, stock);
      } catch (error) {
        // One missing price shouldn't take the whole dashboard down
        if (!(error instanceof MarketDataError)) throw error;
      }
    }),
  );

  const sessions = [...stocks.values()].flatMap(({ asOf }) => asOf ?? []);
  const firstSession = sessions.sort()[0];
  const recentOrders = firstSession
    ? await db.orm.public.Order.where({ userId: user.id })
        .where((order) =>
          order.createdAt.gte(startOfIstDay(istDate(new Date(firstSession)))),
        )
        .all()
    : [];

  const portfolio = buildPortfolio(
    user.cash,
    holdings,
    recentOrders,
    (symbol, exchange) => {
      const stock = stocks.get(symbol);
      const quote = stock?.quotes.find((q) => q.exchange === exchange);
      return stock && quote ? { ...quote, asOf: stock.asOf } : null;
    },
  );
  return { ...portfolio, pricesAsOf: sessions.at(-1) ?? null };
}

/** Shares of one stock the user owns, per exchange. */
export async function getSharesOwned(userId: string, symbol: string) {
  const holdings = await db.orm.public.Holding.where({ userId, symbol }).all();
  const owned = (exchange: string) =>
    holdings.find((holding) => holding.exchange === exchange)?.quantity ?? 0;
  return { NSE: owned("NSE"), BSE: owned("BSE") };
}

export const ORDERS_PER_PAGE = 10;

/** One page of trades, newest first. A page past the end gives the last one. */
export async function getOrders(
  userId: string,
  { side, page: requested }: { side?: OrderSide; page: number },
) {
  const all = db.orm.public.Order.where({ userId });
  const matching = side ? all.where({ side }) : all;

  const { count } = await matching.aggregate((aggregate) => ({
    count: aggregate.count(),
  }));
  const pages = Math.max(1, Math.ceil(count / ORDERS_PER_PAGE));
  const page = Math.min(requested, pages);

  const orders = await matching
    .orderBy([(order) => order.createdAt.desc(), (order) => order.id.desc()])
    .limit(ORDERS_PER_PAGE)
    .offset((page - 1) * ORDERS_PER_PAGE)
    .all();
  return { orders, page, pages };
}
