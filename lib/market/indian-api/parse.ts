import { z } from "zod";

import {
  MarketDataError,
  type DailyClose,
  type Exchange,
  type MarketMover,
  type PriceHistory,
  type Quote,
  type Stock,
  type StockSearchResult,
} from "../types";

// Turns raw IndianAPI responses into our own types. The shapes below were
// checked against real responses, which differ from the docs in places: numbers
// often arrive as strings, and missing ones as null, "" or "0.00".

/** A number as a plain decimal string, or null when it's missing. */
const decimal = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((value) => {
    if (value == null) return null;
    const text = String(value).replaceAll(",", "").trim();
    return /^-?\d+(\.\d+)?$/.test(text) ? text : null;
  });

/** Prices and ratios, where zero or less means "no data". */
const positive = decimal.transform((v) => (v && Number(v) > 0 ? v : null));

const text = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((value) => (value == null ? null : String(value).trim() || null));

const isoDate = text.transform((v) =>
  v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null,
);

function parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  console.error("Unexpected IndianAPI response", result.error.issues.slice(0, 3));
  throw new MarketDataError("BAD_RESPONSE");
}

/** Problems like an unknown stock come back as 200 OK with an `error` field. */
function errorOf(data: unknown): string | null {
  const result = z.object({ error: z.string() }).safeParse(data);
  return result.success ? result.data.error : null;
}

const twoPlaces = (value: string | null) =>
  value === null ? null : Number(value).toFixed(2);

const toNumber = (value: string | null) =>
  value === null ? null : Number(value);

// --- Lists on the home page -------------------------------------------------

const mostActiveSchema = z.array(
  z.object({
    ticker: z.string(),
    company: z.string(),
    price: positive,
    percent_change: decimal,
    net_change: decimal,
    volume: decimal,
    date: isoDate,
  }),
);

export function parseMostActive(data: unknown): MarketMover[] {
  return parse(mostActiveSchema, data).flatMap((row) => {
    if (!row.price) return [];
    const symbol = row.ticker.replace(/\.NS$/, "");
    return {
      id: symbol,
      name: row.company,
      symbol,
      exchange: "NSE" as const,
      price: row.price,
      change: twoPlaces(row.net_change),
      changePercent: toNumber(row.percent_change),
      volume: toNumber(row.volume),
      tradingDate: row.date,
    };
  });
}

const trendingRow = z.object({
  ticker_id: z.string(),
  company_name: z.string(),
  price: positive,
  percent_change: decimal,
  net_change: decimal,
  volume: decimal,
  date: isoDate,
  exchange_type: z.string().nullish(),
});

const trendingSchema = z.object({
  trending_stocks: z.object({
    top_gainers: z.array(trendingRow),
    top_losers: z.array(trendingRow),
  }),
});

export function parseTrending(data: unknown) {
  const toMovers = (rows: z.output<typeof trendingRow>[]): MarketMover[] =>
    rows.flatMap((row) => {
      if (!row.price) return [];
      return {
        id: row.ticker_id,
        name: row.company_name,
        symbol: null, // this list only has Reuters codes, not real tickers
        exchange: row.exchange_type?.startsWith("NS")
          ? ("NSE" as const)
          : ("BSE" as const),
        price: row.price,
        change: twoPlaces(row.net_change),
        changePercent: toNumber(row.percent_change),
        volume: toNumber(row.volume),
        tradingDate: row.date,
      };
    });

  const { top_gainers, top_losers } = parse(
    trendingSchema,
    data,
  ).trending_stocks;
  return { gainers: toMovers(top_gainers), losers: toMovers(top_losers) };
}

// --- Search -----------------------------------------------------------------

const searchSchema = z.array(
  z.object({
    commonName: z.string(),
    exchangeCodeNsi: text,
    exchangeCodeBse: text,
  }),
);

/** The app only trades company shares, so funds and ETFs are left out. */
const isFund = (name: string) =>
  /\b(etf|exchange traded fund|mutual fund)\b/i.test(name);

export function parseSearch(data: unknown): StockSearchResult[] {
  if (errorOf(data)) return [];

  return parse(searchSchema, data).flatMap((row) => {
    const symbol = row.exchangeCodeNsi ?? row.exchangeCodeBse;
    if (!symbol || isFund(row.commonName)) return [];
    return {
      symbol,
      name: row.commonName,
      nseSymbol: row.exchangeCodeNsi,
      bseCode: row.exchangeCodeBse,
    };
  });
}

// --- One stock --------------------------------------------------------------

const stockSchema = z.object({
  companyName: z.string(),
  industry: text,
  companyProfile: z.object({
    companyDescription: text,
    isInId: text,
    exchangeCodeNse: text,
    exchangeCodeBse: text,
  }),
  currentPrice: z.object({ NSE: positive, BSE: positive }),
  yearHigh: positive,
  yearLow: positive,
  stockDetailsReusableData: z
    .object({
      price: positive,
      close: positive,
      high: positive,
      low: positive,
      date: text,
      time: text,
      marketCap: positive,
      pPerEBasicExcludingExtraordinaryItemsTTM: positive,
      sectorPriceToEarningsValueRatio: positive,
      currentDividendYieldCommonStockPrimaryIssueLTM: positive,
    })
    .partial()
    .nullish(),
});

/** "24 Dec 2026" and "10:27:36", which the API reports in UTC. */
function parseTradeTime(date?: string | null, time?: string | null) {
  const parsed = new Date(`${date} ${time ?? "10:00:00"} UTC`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function parseStock(data: unknown): Stock | null {
  if (errorOf(data)) return null;

  const raw = parse(stockSchema, data);
  const { exchangeCodeNse, exchangeCodeBse } = raw.companyProfile;
  const symbol = exchangeCodeNse ?? exchangeCodeBse;
  if (!symbol) return null;

  // `close`, `high` and `low` describe one exchange without naming it. It's the
  // one whose price matches, which is BSE for anything listed there.
  const details = raw.stockDetailsReusableData;
  const { NSE, BSE } = raw.currentPrice;
  const statsExchange: Exchange | null =
    details?.price && details.price === BSE
      ? "BSE"
      : details?.price && details.price === NSE
        ? "NSE"
        : null;

  const quotes: Quote[] = [];
  if (NSE && exchangeCodeNse) {
    quotes.push({ exchange: "NSE", price: NSE, previousClose: null });
  }
  if (BSE && exchangeCodeBse) {
    quotes.push({ exchange: "BSE", price: BSE, previousClose: null });
  }
  for (const quote of quotes) {
    if (quote.exchange === statsExchange) {
      quote.previousClose = details?.close ?? null;
    }
  }

  return {
    symbol,
    aliases: [exchangeCodeNse, exchangeCodeBse].filter((v) => v !== null),
    name: raw.companyName,
    industry: raw.industry,
    description: raw.companyProfile.companyDescription,
    isin: raw.companyProfile.isInId,
    bseCode: exchangeCodeBse,
    quotes,
    asOf: parseTradeTime(details?.date, details?.time),
    statsExchange,
    dayHigh: statsExchange ? (details?.high ?? null) : null,
    dayLow: statsExchange ? (details?.low ?? null) : null,
    yearHigh: raw.yearHigh,
    yearLow: raw.yearLow,
    marketCap: details?.marketCap ?? null,
    peRatio: details?.pPerEBasicExcludingExtraordinaryItemsTTM ?? null,
    sectorPeRatio: details?.sectorPriceToEarningsValueRatio ?? null,
    dividendYield:
      details?.currentDividendYieldCommonStockPrimaryIssueLTM ?? null,
  };
}

// --- Daily closes -----------------------------------------------------------

const historySchema = z.object({
  datasets: z.array(
    z.object({
      metric: z.string(),
      label: z.string().nullish(),
      // [date, value], with extra details after the value for volume
      values: z.array(z.tuple([z.string(), decimal]).rest(z.unknown())),
      meta: z.object({ is_weekly: z.boolean().optional() }).nullish(),
    }),
  ),
});

export function parseHistory(data: unknown): PriceHistory {
  if (errorOf(data)) return { exchange: null, weekly: false, points: [] };

  const { datasets } = parse(historySchema, data);
  const prices = datasets.find(({ metric }) => metric === "Price");
  const volumes = new Map(
    datasets
      .find(({ metric }) => metric === "Volume")
      ?.values.map(([date, volume]) => [date, toNumber(volume)]),
  );

  const points: DailyClose[] = (prices?.values ?? []).flatMap(
    ([date, close]) => {
      if (!close || Number(close) <= 0) return [];
      return { date, close: Number(close), volume: volumes.get(date) ?? null };
    },
  );

  const label = prices?.label ?? "";
  return {
    exchange: label.includes("NSE")
      ? "NSE"
      : label.includes("BSE")
        ? "BSE"
        : null,
    weekly: prices?.meta?.is_weekly ?? false,
    points,
  };
}
