// Provider-neutral market data types. The rest of the app only knows these, so
// swapping IndianAPI for another source means writing one new provider.

export const EXCHANGES = ["NSE", "BSE"] as const;
export type Exchange = (typeof EXCHANGES)[number];

export type Quote = {
  exchange: Exchange;
  /** Last traded price in rupees, as a decimal string so no precision is lost. */
  price: string;
  /** Close of the session before `asOf`. Null when the provider doesn't supply it. */
  previousClose: string | null;
};

export type Stock = {
  /** NSE symbol, or the BSE code for stocks that only trade on BSE. */
  symbol: string;
  /** Every identifier the provider accepts for this exact stock. */
  aliases: string[];
  name: string;
  industry: string | null;
  description: string | null;
  isin: string | null;
  bseCode: string | null;
  quotes: Quote[];
  /** ISO time of the last trade. */
  asOf: string | null;
  /** Day and 52 week ranges come from this exchange only. */
  statsExchange: Exchange | null;
  dayHigh: string | null;
  dayLow: string | null;
  yearHigh: string | null;
  yearLow: string | null;
  /** In crore rupees. */
  marketCap: string | null;
  peRatio: string | null;
  sectorPeRatio: string | null;
  dividendYield: string | null;
};

export type MarketMover = {
  /** Identifier to open the stock with. Not always the ticker. */
  id: string;
  name: string;
  /** Null when the provider's list doesn't include the ticker. */
  symbol: string | null;
  exchange: Exchange;
  price: string;
  change: string | null;
  changePercent: number | null;
  volume: number | null;
  /** ISO date (yyyy-mm-dd) of the session the numbers belong to. */
  tradingDate: string | null;
};

export type MarketMovers = {
  active: MarketMover[];
  gainers: MarketMover[];
  losers: MarketMover[];
};

export type StockSearchResult = {
  symbol: string;
  name: string;
  nseSymbol: string | null;
  bseCode: string | null;
};

/** Closing price on a date. */
export type DailyClose = { date: string; close: number; volume: number | null };

export type PriceHistory = {
  /** The exchange the closes are from. Null when the provider doesn't say. */
  exchange: Exchange | null;
  /** Longer periods only have one close per week. */
  weekly: boolean;
  points: DailyClose[];
};

export type HistoryPeriod = "1m" | "6m" | "1yr" | "3yr" | "5yr";

export interface MarketDataProvider {
  getMostActive(): Promise<MarketMover[]>;
  getGainersAndLosers(): Promise<Pick<MarketMovers, "gainers" | "losers">>;
  search(query: string): Promise<StockSearchResult[]>;
  /** Null when the provider doesn't know the stock. */
  getStock(id: string): Promise<Stock | null>;
  getHistory(symbol: string, period: HistoryPeriod): Promise<PriceHistory>;
}

export type MarketDataErrorCode =
  | "NOT_CONFIGURED"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "UNAVAILABLE"
  | "BAD_RESPONSE";

const errorMessages: Record<MarketDataErrorCode, string> = {
  NOT_CONFIGURED: "Market data isn’t set up on this server.",
  RATE_LIMITED: "We’ve hit our market data limit. Try again in a few minutes.",
  TIMEOUT: "The market data service took too long to reply. Try again.",
  UNAVAILABLE: "The market data service isn’t reachable. Try again shortly.",
  BAD_RESPONSE: "The market data service sent something we couldn’t read.",
};

/** `message` is always safe to show to users. */
export class MarketDataError extends Error {
  constructor(
    readonly code: MarketDataErrorCode,
    options?: ErrorOptions,
  ) {
    super(errorMessages[code], options);
    this.name = "MarketDataError";
  }
}
