"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiErrorMessage, fetchSearch } from "@/lib/api";
import type { StockSearchResult } from "@/lib/market/types";
import { stockHref } from "@/lib/stock-href";
import { cn } from "@/lib/utils";

const MIN_LENGTH = 2;

type SearchState = {
  /** The text these results belong to. */
  query: string;
  results: StockSearchResult[];
  error: string | null;
};

function useStockSearch(input: string) {
  const query = input.trim();
  const settledQuery = useDebouncedValue(query, 350);
  const [state, setState] = useState<SearchState | null>(null);

  useEffect(() => {
    if (settledQuery.length < MIN_LENGTH) return;

    const controller = new AbortController();
    fetchSearch(settledQuery, controller.signal)
      .then((results) => setState({ query: settledQuery, results, error: null }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = apiErrorMessage(error);
        setState({ query: settledQuery, results: [], error: message });
      });
    return () => controller.abort();
  }, [settledQuery]);

  return {
    enabled: query.length >= MIN_LENGTH,
    // Anything other than the answer to what's typed now is still loading
    current: state?.query === query ? state : null,
  };
}

function listings({ nseSymbol, bseCode }: StockSearchResult) {
  return [nseSymbol && `NSE: ${nseSymbol}`, bseCode && `BSE: ${bseCode}`]
    .filter(Boolean)
    .join("  ·  ");
}

/** Search box with a list of matching stocks (the ARIA combobox pattern). */
export function StockSearch() {
  const router = useRouter();
  const listId = useId();
  const container = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const { enabled, current } = useStockSearch(input);
  const results = current?.results ?? [];
  const showPanel = open && enabled;

  const select = (stock: StockSearchResult) => {
    setInput("");
    setOpen(false);
    setActive(-1);
    router.push(stockHref(stock.symbol));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "Enter" && showPanel && results.length > 0) {
      event.preventDefault();
      select(results[Math.max(active, 0)]);
    } else if (
      (event.key === "ArrowDown" || event.key === "ArrowUp") &&
      results.length > 0
    ) {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const from = active === -1 && step === -1 ? 0 : active;
      setActive((from + step + results.length) % results.length);
    }
  };

  return (
    <div
      ref={container}
      role="search"
      className="relative"
      onBlur={(event) => {
        if (!container.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="text"
        role="combobox"
        aria-label="Search stocks"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          showPanel && active >= 0 ? `${listId}-${active}` : undefined
        }
        autoComplete="off"
        spellCheck={false}
        maxLength={60}
        placeholder="Search a company or ticker"
        className="h-10 rounded-lg border-border bg-muted/60 pl-9"
        value={input}
        onChange={(event) => {
          setInput(event.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />

      <div
        className={cn(
          "absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg",
          !showPanel && "hidden",
        )}
      >
        <p role="status" className="sr-only">
          {!current
            ? "Searching"
            : (current.error ?? `${results.length} results`)}
        </p>

        {!current && (
          <div className="space-y-4 p-4" aria-hidden>
            {[0, 1, 2].map((row) => (
              <div key={row} className="space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))}
          </div>
        )}
        {current?.error && (
          <p className="p-4 text-sm text-loss">{current.error}</p>
        )}
        {current && !current.error && results.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">
            No stocks match “{current.query}”. Try the full company name or its
            exact NSE symbol.
          </p>
        )}

        <ul
          id={listId}
          role="listbox"
          aria-label="Stocks"
          className="max-h-96 overflow-y-auto"
        >
          {results.map((stock, index) => (
            <li
              key={stock.symbol}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className="cursor-pointer px-4 py-3 aria-selected:bg-muted"
              onMouseEnter={() => setActive(index)}
              // Keep focus in the input, so the list doesn't close first
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(stock)}
            >
              <p className="truncate text-sm font-medium">{stock.name}</p>
              <p className="mt-0.5 text-xs whitespace-pre text-muted-foreground">
                {listings(stock)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
