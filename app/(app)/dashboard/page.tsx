import type { Metadata } from "next";
import { Suspense } from "react";

import { AccountOverview } from "@/components/dashboard/account-overview";
import { HoldingsTable } from "@/components/dashboard/holdings-table";
import { OrderHistory } from "@/components/dashboard/order-history";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getOrders, getPortfolio } from "@/lib/trading/queries";
import type { OrderSide } from "@/lib/trading/rules";

export const metadata: Metadata = { title: "Dashboard | PaperFolio" };

async function PortfolioSection() {
  const user = await requireUser();
  const portfolio = await getPortfolio(user);

  return (
    <>
      <AccountOverview portfolio={portfolio} />
      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">Holdings</h2>
        <HoldingsTable positions={portfolio.positions} />
      </section>
    </>
  );
}

const sides: Record<string, OrderSide> = { buy: "BUY", sell: "SELL" };

async function HistorySection({
  searchParams,
}: Pick<PageProps<"/dashboard">, "searchParams">) {
  const user = await requireUser();
  const query = await searchParams;
  const side = typeof query.side === "string" ? sides[query.side] : undefined;
  const requested = Math.floor(Number(query.page));
  const page = requested >= 1 ? requested : 1;

  const history = await getOrders(user.id, { side, page });
  return <OrderHistory {...history} side={side} />;
}

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <div className="space-y-10">
      <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>

      <Suspense
        fallback={
          <div className="space-y-10" aria-hidden>
            <Skeleton className="h-56" />
            <Skeleton className="h-64" />
          </div>
        }
      >
        <PortfolioSection />
      </Suspense>

      <section>
        <h2 className="mb-4 text-xl font-semibold tracking-tight">
          Transactions
        </h2>
        <Suspense fallback={<Skeleton className="h-64" aria-hidden />}>
          <HistorySection searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}
