import "server-only";
import axios, { isAxiosError } from "axios";

import { MarketDataError } from "../types";

// The free and Hobby plans use this host. Paid plans have their own, such as
// https://dev.indianapi.in, which can be set without touching the code.
const http = axios.create({
  baseURL: process.env.INDIAN_API_BASE_URL ?? "https://stock.indianapi.in",
  timeout: 10_000,
});

/** Calls IndianAPI with the secret key. Failures become a MarketDataError. */
export async function requestIndianApi(
  path: string,
  params?: Record<string, string>,
): Promise<unknown> {
  const apiKey = process.env.INDIAN_API_STOCK_MARKET_KEY;
  if (!apiKey) throw new MarketDataError("NOT_CONFIGURED");

  try {
    const { data } = await http.get<unknown>(path, {
      params,
      headers: { "x-api-key": apiKey },
    });
    return data;
  } catch (error) {
    // Log only what's needed. The full Axios error includes the API key.
    const status = isAxiosError(error) ? error.response?.status : undefined;
    const reason = isAxiosError(error) ? error.code : "unknown";
    console.error(`IndianAPI ${path} failed`, { status, reason });

    if (status === 429) throw new MarketDataError("RATE_LIMITED");
    if (reason === "ECONNABORTED" || reason === "ETIMEDOUT") {
      throw new MarketDataError("TIMEOUT");
    }
    throw new MarketDataError("UNAVAILABLE");
  }
}
