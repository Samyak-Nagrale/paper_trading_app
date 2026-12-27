import axios, { isAxiosError } from "axios";

import type { ChartRange } from "@/lib/market/ranges";
import type { PriceHistory, StockSearchResult } from "@/lib/market/types";

// Calls from the browser to our own API routes, which hold the secret key.
const api = axios.create({ baseURL: "/api", timeout: 20_000 });

export async function fetchSearch(query: string, signal: AbortSignal) {
  const { data } = await api.get<{ results: StockSearchResult[] }>(
    "/stocks/search",
    { params: { q: query }, signal },
  );
  return data.results;
}

export async function fetchHistory(
  symbol: string,
  range: ChartRange,
  signal: AbortSignal,
) {
  const { data } = await api.get<PriceHistory>(
    `/stocks/${encodeURIComponent(symbol)}/history`,
    { params: { range }, signal },
  );
  return data;
}

/** A message to show for a failed request. */
export function apiErrorMessage(error: unknown) {
  const message =
    isAxiosError<{ error?: string }>(error) && error.response?.data?.error;
  return message || "Couldn’t reach the server. Check your connection.";
}
