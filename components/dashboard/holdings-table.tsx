import Link from "next/link";

import { PriceChange } from "@/components/stocks/price-change";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatQuantity, formatRupees } from "@/lib/format";
import { stockHref } from "@/lib/stock-href";
import type { Position } from "@/lib/trading/portfolio";
import { cn } from "@/lib/utils";

export function HoldingsTable({ positions }: { positions: Position[] }) {
  if (positions.length === 0) {
    return (
      <div className="rounded-2xl border bg-card px-6 py-12 text-center">
        <p className="font-medium">You don’t own any stocks yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Search for a company above, or see what’s trending.
        </p>
        <Link
          href="/home"
          className={cn(buttonVariants({ size: "lg" }), "mt-5 rounded-lg")}
        >
          See trending stocks
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="text-muted-foreground hover:bg-transparent [&>th]:font-normal [&>th]:text-muted-foreground">
            <TableHead className="pl-4 sm:pl-6">Company</TableHead>
            <TableHead className="hidden text-right md:table-cell">
              Quantity
            </TableHead>
            <TableHead className="hidden text-right lg:table-cell">
              Average price
            </TableHead>
            <TableHead className="hidden text-right md:table-cell">
              Market price
            </TableHead>
            <TableHead className="hidden text-right lg:table-cell">
              Invested
            </TableHead>
            <TableHead className="pr-4 text-right md:pr-3">
              Current value
            </TableHead>
            <TableHead className="hidden pr-6 text-right md:table-cell">
              <span className="sr-only">Sell</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {positions.map((position) => (
            <TableRow key={`${position.exchange}-${position.symbol}`}>
              <TableCell className="w-full max-w-0 py-4 pl-4 sm:pl-6 md:w-auto md:max-w-64">
                <Link
                  href={stockHref(position.symbol)}
                  prefetch={false}
                  className="block truncate font-medium underline-offset-4 hover:underline"
                >
                  {position.companyName}
                </Link>
                <p className="mt-0.5 text-muted-foreground">
                  {position.symbol} · {position.exchange}
                </p>
                <p className="mt-0.5 text-muted-foreground tabular-nums md:hidden">
                  {formatQuantity(position.quantity)} at{" "}
                  {formatRupees(position.avgPrice)}
                </p>
              </TableCell>
              <TableCell className="hidden text-right tabular-nums md:table-cell">
                {formatQuantity(position.quantity)}
              </TableCell>
              <TableCell className="hidden text-right tabular-nums lg:table-cell">
                {formatRupees(position.avgPrice)}
              </TableCell>
              <TableCell className="hidden text-right tabular-nums md:table-cell">
                {formatRupees(position.price)}
              </TableCell>
              <TableCell className="hidden text-right tabular-nums lg:table-cell">
                {formatRupees(position.invested)}
              </TableCell>
              <TableCell className="pr-4 text-right md:pr-3">
                <p className="font-medium tabular-nums">
                  {formatRupees(position.value)}
                </p>
                <PriceChange
                  amount={position.profit}
                  percent={position.profitPercent}
                  className="mt-0.5"
                />
              </TableCell>
              <TableCell className="hidden pr-6 text-right md:table-cell">
                <Link
                  href={stockHref(position.symbol, {
                    side: "SELL",
                    exchange: position.exchange,
                  })}
                  prefetch={false}
                  aria-label={`Sell ${position.companyName}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "rounded-lg",
                  )}
                >
                  Sell
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
