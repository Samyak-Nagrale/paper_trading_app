# PaperFolio

Paper trading for Indian stocks. Every account starts with ₹10,00,000 of virtual
money and trades NSE and BSE shares at real market prices. No order ever reaches
an exchange.

Built with Next.js, Clerk, Prisma 8 on PostgreSQL, shadcn/ui and Recharts.
Market data comes from [IndianAPI](https://indianapi.in/documentation/indian-stock-market).

## Set up

1. Install packages: `bun install`
2. Create `.env`:

   | Variable | What it is |
   | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk keys |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-in`, `/sign-up` |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/home` |
   | `INDIAN_API_STOCK_MARKET_KEY` | IndianAPI key. Only the server reads it |
   | `INDIAN_API_BASE_URL` | Optional. Paid IndianAPI plans use their own address |

3. Create the tables: `bun prisma db migrate`
4. Start the app: `bun dev`

## Where things are

| Folder | What's in it |
| --- | --- |
| `lib/market` | Market data. `index.ts` is the way in, and `indian-api/` is the only code that knows about IndianAPI |
| `lib/trading` | Trading rules, settling trades, and portfolio totals |
| `actions` | Server actions for trading and profiles |
| `app/(app)` | The pages behind login |

To use another data source, write a `MarketDataProvider` (see
`lib/market/types.ts`) and point `lib/market/index.ts` at it.

## Checks

```bash
bun run test
bun run typecheck
bun run lint
```

The tests that settle trades need a real database, and are skipped without one.
They delete data, so give them a throwaway database that has been migrated:

```bash
TEST_DATABASE_URL=postgresql://... bun run test
```
