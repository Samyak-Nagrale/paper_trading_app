import { MarketDataError } from "./types";

// A small in-memory cache in front of the market data provider. It's used
// instead of Next's `use cache` because placing a trade needs to say how old a
// price may be, and pages should fall back to the last known price when the
// provider is down. Each server process has its own copy.

type Entry = { value: unknown; storedAt: number };

const MAX_ENTRIES = 500;

// Kept on globalThis so hot reloads in development don't throw it away
const store = globalThis as unknown as {
  marketCache?: Map<string, Entry>;
  marketRequests?: Map<string, Promise<unknown>>;
};
const entries = (store.marketCache ??= new Map());
const inFlight = (store.marketRequests ??= new Map());

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;

type CacheOptions = {
  /** Use a cached value up to this old without asking the provider. */
  maxAge: number;
  /** If the provider fails, fall back to a value up to this old. Default: never. */
  staleIfError?: number;
};

/** Stores a value under a key without loading it. */
export function remember(key: string, value: unknown) {
  entries.delete(key); // re-insert so the oldest entry is always first
  entries.set(key, { value, storedAt: Date.now() });
  if (entries.size > MAX_ENTRIES) {
    entries.delete(entries.keys().next().value as string);
  }
}

export async function cached<T>(
  key: string,
  { maxAge, staleIfError = 0 }: CacheOptions,
  load: () => Promise<T>,
): Promise<T> {
  const entry = entries.get(key);
  const age = entry ? Date.now() - entry.storedAt : Infinity;
  if (entry && age <= maxAge) return entry.value as T;

  try {
    // Callers asking for the same thing at the same time share one request
    let request = inFlight.get(key) as Promise<T> | undefined;
    if (!request) {
      request = load().finally(() => inFlight.delete(key));
      inFlight.set(key, request);
    }
    const value = await request;

    remember(key, value);
    return value;
  } catch (error) {
    if (error instanceof MarketDataError && entry && age < staleIfError) {
      return entry.value as T;
    }
    throw error;
  }
}
