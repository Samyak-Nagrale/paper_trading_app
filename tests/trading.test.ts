import { describe, expect, test } from "bun:test";

import { buildPortfolio, dayChange } from "@/lib/trading/portfolio";
import {
  applyTrade,
  isPriceTooOld,
  priceMovedTooFar,
  TradeError,
} from "@/lib/trading/rules";

describe("applyTrade", () => {
  test("buying takes cash and averages the price", () => {
    const first = applyTrade(
      { cash: "1000000", holding: null },
      { side: "BUY", quantity: 10, price: "100.10" },
    );
    expect(first).toEqual({
      cash: "998999",
      holding: { quantity: 10, avgPrice: "100.1" },
    });
    const second = applyTrade(first, {
      side: "BUY",
      quantity: 20,
      price: "130.40",
    });
    expect(second.holding).toEqual({ quantity: 30, avgPrice: "120.3" });
  });

  test("money stays exact where floats would drift", () => {
    let account: Parameters<typeof applyTrade>[0] = {
      cash: "0.30",
      holding: null,
    };
    for (let i = 0; i < 3; i++) {
      account = applyTrade(account, { side: "BUY", quantity: 1, price: "0.10" });
    }
    expect(account.cash).toBe("0");
  });

  test("can spend exactly everything, but not a paisa more", () => {
    const buy = (cash: string) =>
      applyTrade(
        { cash, holding: null },
        { side: "BUY", quantity: 3, price: "33.33" },
      );
    expect(buy("99.99").cash).toBe("0");
    expect(() => buy("99.98")).toThrow(TradeError);
  });

  test("selling returns cash and keeps the average price", () => {
    const account = { cash: "5", holding: { quantity: 10, avgPrice: "100" } };
    const sell = (quantity: number) =>
      applyTrade(account, { side: "SELL", quantity, price: "150.25" });
    expect(sell(4)).toEqual({
      cash: "606",
      holding: { quantity: 6, avgPrice: "100" },
    });
    expect(sell(10).holding).toBeNull();
    expect(() => sell(11)).toThrow("You only own 10 shares");
  });

  test("can't sell what isn't owned", () => {
    expect(() =>
      applyTrade(
        { cash: "5", holding: null },
        { side: "SELL", quantity: 1, price: "1" },
      ),
    ).toThrow(TradeError);
  });
});

test("price checks before a trade", () => {
  expect(priceMovedTooFar("100", "100.5")).toBe(false);
  expect(priceMovedTooFar("100", "100.51")).toBe(true);
  expect(priceMovedTooFar("100", "99.4")).toBe(true);

  const now = new Date("2026-12-27T10:00:00Z");
  expect(isPriceTooOld("2026-12-24T10:27:36Z", now)).toBe(false);
  expect(isPriceTooOld("2026-10-28T10:30:01Z", now)).toBe(true);
  expect(isPriceTooOld(null, now)).toBe(true);
});

const holding = {
  symbol: "TCS",
  companyName: "Tata Consultancy Services",
  exchange: "NSE" as const,
  quantity: 10,
  avgPrice: "100",
};
const latest = {
  price: "110",
  previousClose: "105",
  asOf: "2026-12-24T10:00:00Z",
};
const order = {
  symbol: "TCS",
  exchange: "NSE" as const,
  side: "BUY" as const,
  quantity: 4,
  price: "108",
  createdAt: new Date("2026-12-24T05:00:00Z"),
};

describe("dayChange", () => {
  const change = (orders: Parameters<typeof dayChange>[2]) =>
    dayChange(holding, latest, orders)?.toNumber();

  test("shares held overnight count from the previous close", () => {
    expect(change([])).toBe(50);
    const yesterday = new Date("2026-12-23T05:00:00Z");
    expect(change([{ ...order, createdAt: yesterday }])).toBe(50);
  });
  test("shares bought in the session count from their own price", () => {
    expect(change([order])).toBe(6 * 5 + 4 * 2);
  });
  test("sales come out of the oldest shares", () => {
    // Held 8, bought 4, sold 2: 6 old ones and 4 new ones are left
    expect(change([order, { ...order, side: "SELL", quantity: 2 }])).toBe(38);
  });
  test("unknown without a previous close", () => {
    expect(dayChange(holding, { ...latest, previousClose: null }, [])).toBeNull();
  });
});

describe("buildPortfolio", () => {
  test("adds up positions, and counts past sales in the total", () => {
    // 10,00,000 to start, 1,000 invested, and 200 made on earlier sales
    const portfolio = buildPortfolio("999200", [holding], [], () => latest);
    expect(portfolio).toMatchObject({
      invested: "1000.00",
      value: "1100.00",
      totalProfit: "300.00",
      totalProfitPercent: "0.03",
      dayProfit: "50.00",
      dayProfitPercent: "4.76",
    });
    expect(portfolio.positions[0]).toMatchObject({
      profit: "100.00",
      profitPercent: "10.00",
    });
  });

  test("totals are unknown when a price is missing", () => {
    const other = { ...holding, symbol: "INFY" };
    const portfolio = buildPortfolio("0", [holding, other], [], (symbol) =>
      symbol === "TCS" ? latest : null,
    );
    expect(portfolio.invested).toBe("2000.00");
    expect(portfolio.value).toBeNull();
    expect(portfolio.totalProfit).toBeNull();
    expect(portfolio.positions[0].value).toBe("1100.00");
  });

  test("an empty account", () => {
    const portfolio = buildPortfolio("1000000", [], [], () => null);
    expect(portfolio).toMatchObject({
      value: "0.00",
      totalProfit: "0.00",
      dayProfitPercent: null,
    });
  });
});
