import "server-only";

import { MarketDataError } from "./types";

/** Error response for our own API routes. Never includes internal details. */
export function marketErrorResponse(error: unknown) {
  if (error instanceof MarketDataError) {
    return Response.json(
      { error: error.message },
      { status: error.code === "RATE_LIMITED" ? 429 : 502 },
    );
  }
  console.error(error);
  return Response.json(
    { error: "Something went wrong. Try again." },
    { status: 500 },
  );
}

export const signedOutResponse = () =>
  Response.json({ error: "Sign in to see market data." }, { status: 401 });
