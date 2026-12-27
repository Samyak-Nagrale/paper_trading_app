import "server-only";

import { cached, HOUR, MINUTE, remember, SECOND } from "./cache";
import { istDate, pricesMayBeMoving } from "./hours";
import { indianApiProvider } from "./indian-api/provider";
import { RANGE_PERIODS, sliceToRange, type ChartRange } from "./ranges";
import {
  MarketDataError,
  type HistoryPeriod,
  type MarketDataProvider,
  type MarketMovers,
  type PriceHistory,
  type Stock,
  type StockSearchResult,
} from "./types";

// Everything the app needs to know about the market goes through this file.
// To change the data source, point `provider` at another MarketDataProvider.
const provider: MarketDataProvider = indianApiProvider;

/** Cache longer while the market is closed, since nothing can change. */
const whileMoving = (moving: number, still: number) =>
  pricesMayBeMoving() ? moving : still;

export type MoversResult = {
  [List in keyof MarketMovers]: MarketMovers[List] | MarketDataError;
};

/** The two lists come from different endpoints, so one can fail on its own. */
export async function getMarketMovers(): Promise<MoversResult> {
  const options = {
    maxAge: whileMoving(5 * MINUTE, HOUR),
    staleIfError: 24 * HOUR,
  };
  const orError = <T>(promise: Promise<T>) =>
    promise.catch((error: unknown) => {
      if (error instanceof MarketDataError) return error;
      throw error;
    });

  const [active, trending] = await Promise.all([
    orError(cached("active", options, () => provider.getMostActive())),
    orError(cached("trending", options, () => provider.getGainersAndLosers())),
  ]);

  return {
    active,
    gainers: trending instanceof MarketDataError ? trending : trending.gainers,
    losers: trending instanceof MarketDataError ? trending : trending.losers,
  };
}

/**
 * Finds stocks by company name, NSE symbol or BSE code. The search endpoint only
 * matches names, so a single word it doesn't know is also tried as an identifier.
 */
export async function searchStocks(
  query: string,
): Promise<StockSearchResult[]> {
  const term = query.trim().toLowerCase();

  return cached(`search:${term}`, { maxAge: 24 * HOUR }, async () => {
    const matches = await provider.search(term);
    if (matches.length > 0) return matches;
    if (!/^[a-z0-9&-]{2,}$/.test(term)) return [];

    const stock = await provider.getStock(term.toUpperCase());
    if (!stock) return [];
    return [
      {
        symbol: stock.symbol,
        name: stock.name,
        nseSymbol: stock.symbol === stock.bseCode ? null : stock.symbol,
        bseCode: stock.bseCode,
      },
    ];
  });
}

function getPeriodHistory(
  symbol: string,
  period: HistoryPeriod,
): Promise<PriceHistory> {
  return cached(
    `history:${symbol}:${period}`,
    { maxAge: whileMoving(HOUR, 6 * HOUR), staleIfError: 24 * HOUR },
    () => provider.getHistory(symbol, period),
  );
}

export async function getPriceHistory(
  symbol: string,
  range: ChartRange,
): Promise<PriceHistory> {
  const history = await getPeriodHistory(symbol, RANGE_PERIODS[range]);
  return { ...history, points: sliceToRange(history.points, range) };
}

const stockKey = (id: string) => `stock:${id.toUpperCase()}`;

/** A stock with its latest prices, or null if there's no such stock. */
export async function getStock(id: string): Promise<Stock | null> {
  const stock = await cached(
    stockKey(id),
    { maxAge: whileMoving(MINUTE, 30 * MINUTE), staleIfError: 24 * HOUR },
    async () => {
      const found = await provider.getStock(id);
      // Looked up by another identifier? Save the redirect a second request.
      if (found && stockKey(found.symbol) !== stockKey(id)) {
        remember(stockKey(found.symbol), found);
      }
      return found;
    },
  );
  return stock && withPreviousCloses(stock);
}

/**
 * A price fresh enough to trade on. Unlike `getStock` it never falls back to an
 * old one, and it only accepts the exact symbol, because the provider guesses
 * when it doesn't recognise a name.
 */
export async function getTradableStock(symbol: string): Promise<Stock | null> {
  const stock = await cached(
    stockKey(symbol),
    { maxAge: 15 * SECOND },
    () => provider.getStock(symbol),
  );
  return stock?.symbol === symbol ? stock : null;
}

/**
 * The provider gives a previous close for one exchange only. For the other one,
 * use the last daily close before the current session.
 */
async function withPreviousCloses(stock: Stock): Promise<Stock> {
  if (!stock.asOf || stock.quotes.every((quote) => quote.previousClose)) {
    return stock;
  }

  let history: PriceHistory;
  try {
    history = await getPeriodHistory(stock.symbol, "1m");
  } catch (error) {
    if (error instanceof MarketDataError) return stock; // the change shows as "–"
    throw error;
  }

  const session = istDate(new Date(stock.asOf));
  const previous = history.points.findLast(({ date }) => date < session);

  return {
    ...stock,
    quotes: stock.quotes.map((quote) =>
      quote.previousClose || quote.exchange !== history.exchange || !previous
        ? quote
        : { ...quote, previousClose: previous.close.toFixed(2) },
    ),
  };
}
