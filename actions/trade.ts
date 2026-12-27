"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getUser } from "@/lib/auth";
import { getTradableStock } from "@/lib/market";
import { EXCHANGES, MarketDataError, type Exchange } from "@/lib/market/types";
import { executeTrade } from "@/lib/trading/execute";
import {
  isPriceTooOld,
  MAX_ORDER_QUANTITY,
  priceMovedTooFar,
  TradeError,
} from "@/lib/trading/rules";
import { db } from "@/src/prisma/db";

type Failure = { ok: false; message: string; newPrice?: string };

const quoteInput = z.object({
  symbol: z.string().min(1).max(30),
  exchange: z.enum(EXCHANGES),
});

const orderInput = quoteInput.extend({
  side: z.enum(["BUY", "SELL"]),
  quantity: z.number().int().min(1).max(MAX_ORDER_QUANTITY),
  /** What the user saw. It's only compared, never used to settle the trade. */
  reviewedPrice: z.string().regex(/^\d{1,12}(\.\d{1,6})?$/),
  idempotencyKey: z.uuid(),
});

const signedOut: Failure = { ok: false, message: "Sign in to trade." };

function toFailure(error: unknown): Failure {
  if (error instanceof TradeError || error instanceof MarketDataError) {
    return { ok: false, message: error.message };
  }
  console.error("Trade failed", error);
  return {
    ok: false,
    message: "Something went wrong and nothing was traded. Try again.",
  };
}

async function getMarketPrice(symbol: string, exchange: Exchange) {
  const stock = await getTradableStock(symbol);
  if (!stock) {
    throw new TradeError("STOCK_NOT_FOUND", "We couldn’t find this stock.");
  }
  const quote = stock.quotes.find((q) => q.exchange === exchange);
  if (!quote) {
    throw new TradeError(
      "EXCHANGE_NOT_SUPPORTED",
      `There’s no ${exchange} price for this stock.`,
    );
  }
  if (isPriceTooOld(stock.asOf)) {
    throw new TradeError(
      "PRICE_TOO_OLD",
      "This stock hasn’t traded recently, so there’s no current price to use.",
    );
  }
  return { stock, price: quote.price };
}

/** The current market price, for the order review step. */
export async function getTradeQuote(
  input: z.input<typeof quoteInput>,
): Promise<{ ok: true; price: string } | Failure> {
  const parsed = quoteInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check your order." };

  try {
    if (!(await getUser())) return signedOut;
    const { price } = await getMarketPrice(
      parsed.data.symbol,
      parsed.data.exchange,
    );
    return { ok: true, price };
  } catch (error) {
    return toFailure(error);
  }
}

/** Buys or sells at the market price the server looks up right now. */
export async function placeOrder(
  input: z.input<typeof orderInput>,
): Promise<{ ok: true; price: string } | Failure> {
  const parsed = orderInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check your order." };
  const { reviewedPrice, ...order } = parsed.data;

  try {
    const user = await getUser();
    if (!user) return signedOut;

    const { stock, price } = await getMarketPrice(order.symbol, order.exchange);
    if (priceMovedTooFar(reviewedPrice, price)) {
      return {
        ok: false,
        message: "The price moved while you were reviewing. Check it again.",
        newPrice: price,
      };
    }

    const executed = await executeTrade(db, {
      ...order,
      userId: user.id,
      companyName: stock.name,
      price,
    });

    revalidatePath("/home");
    revalidatePath("/dashboard");
    return { ok: true, price: executed.price };
  } catch (error) {
    return toFailure(error);
  }
}
