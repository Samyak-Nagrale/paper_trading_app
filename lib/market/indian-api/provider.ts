import type { MarketDataProvider } from "../types";
import { requestIndianApi } from "./client";
import {
  parseHistory,
  parseMostActive,
  parseSearch,
  parseStock,
  parseTrending,
} from "./parse";

// https://indianapi.in/documentation/indian-stock-market
export const indianApiProvider: MarketDataProvider = {
  async getMostActive() {
    return parseMostActive(await requestIndianApi("/NSE_most_active"));
  },

  async getGainersAndLosers() {
    return parseTrending(await requestIndianApi("/trending"));
  },

  async search(query) {
    return parseSearch(await requestIndianApi("/industry_search", { query }));
  },

  async getStock(id) {
    return parseStock(await requestIndianApi("/stock", { name: id }));
  },

  async getHistory(symbol, period) {
    return parseHistory(
      await requestIndianApi("/historical_data", {
        stock_name: symbol,
        period,
        filter: "price",
      }),
    );
  },
};
