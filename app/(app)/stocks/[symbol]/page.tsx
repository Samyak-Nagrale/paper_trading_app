import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { LoadError } from "@/components/app/notice";
import { OrderForm } from "@/components/stocks/order-form";
import { PriceChange } from "@/components/stocks/price-change";
import { PriceChart } from "@/components/stocks/price-chart";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import {
  formatCrores,
  formatDateTime,
  formatNumber,
  formatRupees,
  NO_VALUE,
} from "@/lib/format";
import { getPriceHistory, getStock } from "@/lib/market";
import { quoteChange } from "@/lib/market/quote";
import { MarketDataError, type Stock } from "@/lib/market/types";
import { stockHref } from "@/lib/stock-href";
import { getSharesOwned } from "@/lib/trading/queries";

export const metadata: Metadata = { title: "Stock | PaperFolio" };

function StockHeader({ stock }: { stock: Stock }) {
  const [main, other] = stock.quotes;
  const mainChange = quoteChange(main);

  return (
    <header>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {stock.name}
      </h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{stock.symbol}</span>
        {stock.quotes.map(({ exchange }) => (
          <Badge key={exchange} variant="outline" className="rounded-md">
            {exchange}
          </Badge>
        ))}
        {stock.industry && <span>{stock.industry}</span>}
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
          {formatRupees(main.price)}
        </span>
        <PriceChange
          amount={mainChange.amount}
          percent={mainChange.percent}
          icon
          className="font-medium"
        />
        <span className="text-sm text-muted-foreground">
          on {main.exchange}
        </span>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {other && (
          <span>
            {other.exchange} {formatRupees(other.price)}{" "}
            <PriceChange percent={quoteChange(other).percent} />
          </span>
        )}
        {stock.asOf && <span>Last traded {formatDateTime(stock.asOf)}</span>}
      </p>
    </header>
  );
}

function StockFacts({ stock }: { stock: Stock }) {
  const range = (low: string | null, high: string | null) =>
    low && high ? `${formatRupees(low)} to ${formatRupees(high)}` : NO_VALUE;
  const change = stock.quotes.find((q) => q.exchange === stock.statsExchange);

  const facts = [
    { label: "Day’s range", value: range(stock.dayLow, stock.dayHigh) },
    { label: "52-week range", value: range(stock.yearLow, stock.yearHigh) },
    {
      label: "Previous close",
      value: formatRupees(change?.previousClose ?? null),
    },
    { label: "Market cap", value: formatCrores(stock.marketCap) },
    { label: "P/E ratio", value: formatNumber(stock.peRatio) },
    { label: "Sector P/E", value: formatNumber(stock.sectorPeRatio) },
    {
      label: "Dividend yield",
      value: stock.dividendYield
        ? `${formatNumber(stock.dividendYield)}%`
        : NO_VALUE,
    },
    { label: "BSE code", value: stock.bseCode ?? NO_VALUE },
    { label: "ISIN", value: stock.isin ?? NO_VALUE },
  ];

  return (
    <section className="rounded-2xl border bg-card p-4 sm:p-6">
      <h2 className="text-lg font-semibold">Key numbers</h2>
      <dl className="mt-4 grid gap-x-10 sm:grid-cols-2">
        {facts.map(({ label, value }) => (
          <div
            key={label}
            className="flex justify-between gap-4 border-b py-3 text-sm"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {stock.statsExchange && (
        <p className="mt-4 text-xs text-muted-foreground">
          The day’s range and previous close are from {stock.statsExchange}.
        </p>
      )}
    </section>
  );
}

async function loadStock(symbol: string) {
  try {
    const [stock, history] = await Promise.all([
      getStock(symbol),
      // The chart can load without the page, so it's allowed to fail
      getPriceHistory(symbol, "1M").catch(() => null),
    ]);
    return { stock, history };
  } catch (error) {
    if (error instanceof MarketDataError) return { error: error.message };
    throw error;
  }
}

async function StockContent({
  params,
  searchParams,
}: PageProps<"/stocks/[symbol]">) {
  const user = await requireUser();
  const id = decodeURIComponent((await params).symbol);
  const query = await searchParams;

  const { stock, history, error } = await loadStock(id);
  if (error) return <LoadError message={error} />;
  if (!stock) notFound();
  // Lists link with other identifiers. Settle on one address per stock.
  if (stock.symbol !== id) redirect(stockHref(stock.symbol));

  if (stock.quotes.length === 0) {
    return (
      <LoadError message={`There’s no price for ${stock.name} right now.`} />
    );
  }

  const owned = await getSharesOwned(user.id, stock.symbol);
  const exchange =
    stock.quotes.find((quote) => quote.exchange === query.exchange)
      ?.exchange ?? stock.quotes[0].exchange;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_21rem] lg:gap-8">
      <div className="min-w-0 space-y-6">
        <title>{`${stock.name} (${stock.symbol}) | PaperFolio`}</title>
        <StockHeader stock={stock} />
        <PriceChart symbol={stock.symbol} initialHistory={history} />
      </div>

      <div className="lg:sticky lg:top-24 lg:row-span-2">
        <OrderForm
          key={`${query.side}-${exchange}`}
          symbol={stock.symbol}
          companyName={stock.name}
          quotes={stock.quotes}
          cash={user.cash}
          owned={owned}
          lastTraded={stock.asOf && formatDateTime(stock.asOf)}
          initialSide={query.side === "sell" ? "SELL" : "BUY"}
          initialExchange={exchange}
        />
      </div>

      <div className="min-w-0 space-y-6">
        <StockFacts stock={stock} />
        {stock.description && (
          <section className="rounded-2xl border bg-card p-4 sm:p-6">
            <h2 className="text-lg font-semibold">About the company</h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
              {stock.description}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

function StockSkeleton() {
  return (
    <div
      className="grid gap-6 lg:grid-cols-[1fr_21rem] lg:gap-8"
      aria-hidden
    >
      <div className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-9 w-72 max-w-full" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-10 w-56" />
        </div>
        <Skeleton className="h-[28rem]" />
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}

export default function StockPage(props: PageProps<"/stocks/[symbol]">) {
  return (
    <Suspense fallback={<StockSkeleton />}>
      <StockContent {...props} />
    </Suspense>
  );
}
