import Decimal from "decimal.js";

import { PriceChange } from "@/components/stocks/price-change";
import { formatDate, formatRupees } from "@/lib/format";
import type { getPortfolio } from "@/lib/trading/queries";

type Props = { portfolio: Awaited<ReturnType<typeof getPortfolio>> };

export function AccountOverview({ portfolio }: Props) {
  const { cash, invested, value, pricesAsOf } = portfolio;
  const accountValue = value && new Decimal(value).plus(cash).toFixed(2);

  const details = [
    { label: "Cash available", value: formatRupees(cash) },
    { label: "Invested", value: formatRupees(invested) },
    { label: "Current value of stocks", value: formatRupees(value) },
  ];

  return (
    <section aria-label="Account overview" className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 p-4 sm:p-6">
        <div>
          <p className="text-sm text-muted-foreground">Account value</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
            {formatRupees(accountValue)}
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <dt className="text-sm text-muted-foreground">
              Overall profit or loss
            </dt>
            <dd className="mt-1 text-lg font-semibold">
              <PriceChange
                amount={portfolio.totalProfit}
                percent={portfolio.totalProfitPercent}
              />
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">
              Latest trading day
              {pricesAsOf && ` (${formatDate(pricesAsOf)})`}
            </dt>
            <dd className="mt-1 text-lg font-semibold">
              <PriceChange
                amount={portfolio.dayProfit}
                percent={portfolio.dayProfitPercent}
              />
            </dd>
          </div>
        </dl>
      </div>

      <dl className="grid divide-y border-t sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {details.map(({ label, value }) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 px-4 py-4 sm:block sm:px-6"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums sm:mt-1 sm:text-lg">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {value === null && (
        <p className="border-t px-4 py-3 text-sm text-muted-foreground sm:px-6">
          Some prices couldn’t be loaded, so your totals aren’t shown. Your
          holdings are safe. Reload the page in a minute.
        </p>
      )}
    </section>
  );
}
