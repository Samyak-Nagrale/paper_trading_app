import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import postgres from "@prisma/orm-postgres/runtime";

import { executeTrade, type TradeRequest } from "@/lib/trading/execute";
import { contract } from "@/src/prisma/db";

// Runs against a real database, because the locking is what's being tested.
// Set TEST_DATABASE_URL to a throwaway, migrated Postgres. It gets emptied!
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("executeTrade", () => {
  const db = postgres({ contract, url: url ?? "postgres://unused" });
  const userId = "user_test";

  const trade = (changes: Partial<TradeRequest> = {}) =>
    executeTrade(db, {
      userId,
      idempotencyKey: crypto.randomUUID(),
      symbol: "TCS",
      companyName: "Tata Consultancy Services",
      exchange: "NSE",
      side: "BUY",
      quantity: 10,
      price: "2474.90",
      ...changes,
    });
  const account = async () => ({
    cash: Number((await db.orm.public.User.first({ id: userId }))?.cash),
    holdings: await db.orm.public.Holding.where({ userId }).all(),
    orders: await db.orm.public.Order.where({ userId }).all(),
  });
  const succeeded = (results: PromiseSettledResult<unknown>[]) =>
    results.filter(({ status }) => status === "fulfilled").length;

  beforeEach(async () => {
    await db.orm.public.Order.where({ userId }).deleteAll();
    await db.orm.public.Holding.where({ userId }).deleteAll();
    await db.orm.public.User.where({ id: userId }).deleteAll();
    await db.orm.public.User.create({ id: userId, email: "test@example.com" });
  });
  afterAll(() => db.close());

  test("buy, then sell everything", async () => {
    await trade();
    let state = await account();
    expect(state.cash).toBe(975251);
    expect(state.holdings[0]).toMatchObject({ symbol: "TCS", quantity: 10 });

    await trade({ side: "SELL", price: "2500" });
    state = await account();
    expect(state.cash).toBe(1000251);
    expect(state.holdings).toHaveLength(0);
    expect(state.orders.map(({ side }) => side).sort()).toEqual(["BUY", "SELL"]);
  });

  test("the two exchanges are separate holdings", async () => {
    await trade();
    expect(trade({ exchange: "BSE", side: "SELL" })).rejects.toThrow(
      "don’t own",
    );
  });

  test("a refused trade changes nothing", async () => {
    await expect(trade({ quantity: 1000 })).rejects.toThrow("enough cash");
    expect(await account()).toEqual({ cash: 1000000, holdings: [], orders: [] });
  });

  test("submitting the same order at once trades only once", async () => {
    const idempotencyKey = crypto.randomUUID();
    const orders = await Promise.all(
      Array.from({ length: 5 }, () => trade({ idempotencyKey })),
    );
    expect(new Set(orders.map(({ id }) => id)).size).toBe(1);
    expect((await account()).cash).toBe(975251);
  });

  test("trades at once can't overspend", async () => {
    // Each costs 4,00,000, so only two of the five fit
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => trade({ quantity: 100, price: "4000" })),
    );
    expect(succeeded(results)).toBe(2);
    const state = await account();
    expect(state.cash).toBe(200000);
    expect(state.holdings[0].quantity).toBe(200);
    expect(state.orders).toHaveLength(2);
  });

  test("trades at once can't oversell", async () => {
    await trade();
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => trade({ side: "SELL", quantity: 4 })),
    );
    expect(succeeded(results)).toBe(2);
    expect((await account()).holdings[0].quantity).toBe(2);
  });
});
