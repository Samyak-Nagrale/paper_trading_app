import Decimal from "decimal.js";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatQuantity, formatRupees } from "@/lib/format";
import { stockHref } from "@/lib/stock-href";
import type { getOrders } from "@/lib/trading/queries";
import type { OrderSide } from "@/lib/trading/rules";
import { cn } from "@/lib/utils";

const filters: { side?: OrderSide; label: string }[] = [
  { label: "All" },
  { side: "BUY", label: "Buys" },
  { side: "SELL", label: "Sales" },
];

function historyHref(side: OrderSide | undefined, page: number) {
  const params = new URLSearchParams();
  if (side) params.set("side", side.toLowerCase());
  if (page > 1) params.set("page", String(page));
  return params.size > 0 ? `/dashboard?${params}` : "/dashboard";
}

type Props = Awaited<ReturnType<typeof getOrders>> & {
  side?: OrderSide;
};

export function OrderHistory({ orders, pages, side, page }: Props) {
  return (
    <>
      <nav aria-label="Filter transactions" className="mb-4 flex gap-1">
        {filters.map((filter) => (
          <Link
            key={filter.label}
            href={historyHref(filter.side, 1)}
            scroll={false}
            aria-current={filter.side === side ? "true" : undefined}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current]:bg-muted aria-[current]:text-foreground"
          >
            {filter.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="rounded-2xl border bg-card px-6 py-12 text-center text-muted-foreground">
          {side
            ? `No ${side === "BUY" ? "buys" : "sales"} yet.`
            : "Your trades will show up here."}
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent [&>th]:font-normal [&>th]:text-muted-foreground">
                <TableHead className="pl-4 sm:pl-6">Stock</TableHead>
                <TableHead className="hidden md:table-cell">Type</TableHead>
                <TableHead className="hidden text-right md:table-cell">
                  Quantity
                </TableHead>
                <TableHead className="hidden text-right md:table-cell">
                  Price
                </TableHead>
                <TableHead className="pr-4 text-right md:pr-3">Total</TableHead>
                <TableHead className="hidden pr-6 text-right md:table-cell">
                  Date
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const type = (
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded-md",
                      order.side === "BUY" ? "text-gain" : "text-loss",
                    )}
                  >
                    {order.side}
                  </Badge>
                );
                return (
                  <TableRow key={order.id}>
                    <TableCell className="w-full max-w-0 py-4 pl-4 sm:pl-6 md:w-auto md:max-w-72">
                      <Link
                        href={stockHref(order.symbol)}
                        prefetch={false}
                        className="block truncate font-medium underline-offset-4 hover:underline"
                      >
                        {order.companyName}
                      </Link>
                      <p className="mt-0.5 text-muted-foreground">
                        {order.symbol} · {order.exchange}
                      </p>
                      <p className="mt-0.5 text-muted-foreground md:hidden">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {type}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {formatQuantity(order.quantity)}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {formatRupees(order.price)}
                    </TableCell>
                    <TableCell className="pr-4 text-right md:pr-3">
                      <p className="font-medium tabular-nums">
                        {formatRupees(
                          new Decimal(order.price).times(order.quantity),
                        )}
                      </p>
                      <p className="mt-0.5 text-muted-foreground tabular-nums md:hidden">
                        {formatQuantity(order.quantity)} at{" "}
                        {formatRupees(order.price)}
                      </p>
                      <p className="mt-1 md:hidden">{type}</p>
                    </TableCell>
                    <TableCell className="hidden pr-6 text-right text-muted-foreground md:table-cell">
                      {formatDateTime(order.createdAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {pages > 1 && (
        <nav
          aria-label="Transaction pages"
          className="mt-4 flex items-center justify-between gap-4 text-sm"
        >
          <PageLink side={side} page={page - 1} pages={pages}>
            Newer
          </PageLink>
          <span className="text-muted-foreground tabular-nums">
            Page {page} of {pages}
          </span>
          <PageLink side={side} page={page + 1} pages={pages}>
            Older
          </PageLink>
        </nav>
      )}
    </>
  );
}

function PageLink({
  side,
  page,
  pages,
  children,
}: {
  side?: OrderSide;
  page: number;
  pages: number;
  children: React.ReactNode;
}) {
  const className = cn(buttonVariants({ variant: "outline" }), "rounded-lg");
  if (page < 1 || page > pages) {
    return (
      <span aria-disabled className={cn(className, "opacity-50")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={historyHref(side, page)} scroll={false} className={className}>
      {children}
    </Link>
  );
}
