import Link from "next/link";

import { LoadError } from "@/components/app/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatCompact, formatDate, formatRupees } from "@/lib/format";
import { getMarketMovers } from "@/lib/market";
import { MarketDataError, type MarketMover } from "@/lib/market/types";
import { stockHref } from "@/lib/stock-href";
import { PriceChange } from "./price-change";

const SHOWN = 5;

const lists = [
  { key: "active", label: "Most active" },
  { key: "gainers", label: "Top gainers" },
  { key: "losers", label: "Top losers" },
] as const;

function MoverRow({ mover }: { mover: MarketMover }) {
  return (
    <li>
      <Link
        href={stockHref(mover.id)}
        prefetch={false} // opening a stock costs market data requests
        className="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-4 transition-colors hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none sm:grid-cols-[1fr_7rem_10rem] sm:px-6"
      >
        <div className="min-w-0">
          <p className="truncate font-medium">{mover.name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {mover.symbol && `${mover.symbol} · `}
            {mover.exchange}
          </p>
        </div>
        <p className="hidden text-right text-sm text-muted-foreground tabular-nums sm:block">
          {formatCompact(mover.volume)}
        </p>
        <div className="text-right">
          <p className="font-medium tabular-nums">
            {formatRupees(mover.price)}
          </p>
          <PriceChange
            amount={mover.change}
            percent={mover.changePercent}
            className="mt-0.5 text-sm"
          />
        </div>
      </Link>
    </li>
  );
}

function MoverList({ movers }: { movers: MarketMover[] | MarketDataError }) {
  if (movers instanceof MarketDataError) {
    return <LoadError message={movers.message} />;
  }
  if (movers.length === 0) {
    return (
      <p className="px-6 py-12 text-center text-muted-foreground">
        There’s nothing in this list right now.
      </p>
    );
  }

  const tradingDate = movers[0].tradingDate;
  return (
    <>
      <div
        className="hidden grid-cols-[1fr_7rem_10rem] gap-4 border-b px-6 py-3 text-sm text-muted-foreground sm:grid"
        aria-hidden
      >
        <span>Company</span>
        <span className="text-right">Volume</span>
        <span className="text-right">Price and day’s change</span>
      </div>
      <ul className="divide-y">
        {movers.slice(0, SHOWN).map((mover) => (
          <MoverRow key={mover.id} mover={mover} />
        ))}
      </ul>
      {tradingDate && (
        <p className="border-t px-4 py-3 text-xs text-muted-foreground sm:px-6">
          Prices from {formatDate(tradingDate)}
        </p>
      )}
    </>
  );
}

export async function MarketMovers() {
  const movers = await getMarketMovers();

  return (
    <Tabs defaultValue="active" className="gap-4">
      <TabsList>
        {lists.map(({ key, label }) => (
          <TabsTrigger key={key} value={key}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {lists.map(({ key }) => (
        <TabsContent
          key={key}
          value={key}
          className="overflow-hidden rounded-2xl border bg-card"
        >
          <MoverList movers={movers[key]} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function MarketMoversSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-9 w-72 max-w-full rounded-full" />
      <div className="divide-y rounded-2xl border">
        {Array.from({ length: SHOWN }, (_, row) => (
          <div key={row} className="flex justify-between px-4 py-4 sm:px-6">
            <div className="space-y-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex flex-col items-end gap-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
