import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { onBoardUser } from "@/actions/auth";
import {
  MarketMovers,
  MarketMoversSkeleton,
} from "@/components/stocks/market-movers";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRupees } from "@/lib/format";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Home | PaperFolio",
};

// Everything in here is only rendered for a logged in user
const HomeContent = async () => {
  const user = await onBoardUser();
  if (!user) return redirect("/sign-in");

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">
          Welcome{user.name ? `, ${user.name}` : ""}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Search for a company, or start with what’s moving the market.
        </p>
      </div>
      <dl>
        <dt className="text-sm text-muted-foreground">Cash to invest</dt>
        <dd className="mt-1 text-2xl font-semibold tracking-tight text-brand tabular-nums">
          {formatRupees(user.cash)}
        </dd>
      </dl>
    </div>
  );
};

// Market data is limited, so it's only fetched for logged in users
const Movers = async () => {
  await requireUser();
  return <MarketMovers />;
};

export default function HomePage() {
  return (
    <>
      <Suspense
        fallback={
          <div className="space-y-3" aria-hidden>
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
        }
      >
        <HomeContent />
      </Suspense>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">
          Trending stocks
        </h2>
        <Suspense fallback={<MarketMoversSkeleton />}>
          <Movers />
        </Suspense>
      </section>
    </>
  );
}
