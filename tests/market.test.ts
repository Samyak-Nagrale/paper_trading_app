import { beforeEach, describe, expect, test } from "bun:test";

import { cached, MINUTE } from "@/lib/market/cache";
import { istDate, pricesMayBeMoving } from "@/lib/market/hours";
import {
  parseHistory,
  parseMostActive,
  parseSearch,
  parseStock,
  parseTrending,
} from "@/lib/market/indian-api/parse";
import { sliceToRange } from "@/lib/market/ranges";
import { MarketDataError } from "@/lib/market/types";
import historyJson from "./fixtures/history.json";
import mostActiveJson from "./fixtures/most-active.json";
import searchJson from "./fixtures/search.json";
import stockJson from "./fixtures/stock.json";
import trendingJson from "./fixtures/trending.json";

// The fixtures are trimmed copies of real IndianAPI responses.

describe("IndianAPI responses", () => {
  test("most active stocks", () => {
    const [first, , noChange] = parseMostActive(mostActiveJson);
    expect(first).toEqual({
      id: "PRISMOYO",
      name: "ORAVEL STAYS LIMITED",
      symbol: "PRISMOYO",
      exchange: "NSE",
      price: "17.23",
      change: "2.16",
      changePercent: 14.3331,
      volume: 1073417987,
      tradingDate: "2026-12-24",
    });
    expect(noChange.changePercent).toBeNull();
  });

  test("gainers and losers", () => {
    const { gainers, losers } = parseTrending(trendingJson);
    expect(gainers[0]).toMatchObject({
      id: "S0005095",
      symbol: null,
      exchange: "BSE",
      price: "661.45",
      changePercent: 15.28,
    });
    expect(losers[0].changePercent).toBeLessThan(0);
  });

  test("search leaves out funds", () => {
    const names = parseSearch(searchJson).map(({ symbol }) => symbol);
    expect(names).toEqual(["TCS", "TMPV"]);
  });

  test("a stock listed on both exchanges", () => {
    const stock = parseStock(stockJson);
    expect(stock).toMatchObject({
      symbol: "TCS",
      bseCode: "532540",
      statsExchange: "BSE",
      asOf: "2026-12-24T10:27:36.000Z",
    });
    // The API's previous close belongs to BSE, so NSE must not borrow it
    expect(stock?.quotes).toEqual([
      { exchange: "NSE", price: "2474.90", previousClose: null },
      { exchange: "BSE", price: "2472.00", previousClose: "2494.00" },
    ]);
  });

  test("daily closes", () => {
    const history = parseHistory(historyJson);
    expect(history).toMatchObject({ exchange: "NSE", weekly: false });
    expect(history.points.at(-1)).toEqual({
      date: "2026-12-24",
      close: 2474.9,
      volume: 2263719,
    });
  });

  test("errors sent as 200 OK", () => {
    expect(parseStock({ error: "Stock not found" })).toBeNull();
    expect(parseHistory({ error: "Unknown stock" }).points).toEqual([]);
    expect(parseSearch({ error: "Nothing" })).toEqual([]);
  });

  test("an unexpected shape is a MarketDataError", () => {
    expect(() => parseStock({ hello: "world" })).toThrow(MarketDataError);
  });
});

test("short chart ranges are cut from longer histories", () => {
  const points = ["2026-09-23", "2026-09-24", "2026-12-16", "2026-12-17", "2026-12-24"].map(
    (date) => ({ date, close: 1, volume: null }),
  );
  const dates = (range: "1W" | "3M" | "6M") =>
    sliceToRange(points, range).map(({ date }) => date);
  expect(dates("1W")).toEqual(["2026-12-17", "2026-12-24"]);
  expect(dates("3M")[0]).toBe("2026-09-24");
  expect(dates("6M")).toHaveLength(5);
  expect(sliceToRange([], "1W")).toEqual([]);
});

test("market hours follow Indian time", () => {
  expect(pricesMayBeMoving(new Date("2026-12-24T09:15:00+05:30"))).toBe(true);
  expect(pricesMayBeMoving(new Date("2026-12-24T17:00:00+05:30"))).toBe(false);
  expect(pricesMayBeMoving(new Date("2026-12-27T11:00:00+05:30"))).toBe(false);
  expect(istDate(new Date("2026-12-24T20:00:00Z"))).toBe("2026-12-25");
});

describe("cache", () => {
  let calls = 0;
  const load = async () => ++calls;
  const fail = async () => {
    throw new MarketDataError("UNAVAILABLE");
  };
  beforeEach(() => void (calls = 0));

  test("reuses fresh values and shares requests in flight", async () => {
    const options = { maxAge: MINUTE };
    const [a, b] = await Promise.all([
      cached("shared", options, load),
      cached("shared", options, load),
    ]);
    expect([a, b, await cached("shared", options, load)]).toEqual([1, 1, 1]);
  });

  test("falls back to an old value only when allowed", async () => {
    await cached("fallback", { maxAge: MINUTE }, load);
    const old = { maxAge: -1, staleIfError: MINUTE };
    expect(await cached<number>("fallback", old, fail)).toBe(1);
    expect(cached("fallback", { maxAge: -1 }, fail)).rejects.toThrow();
  });
});
