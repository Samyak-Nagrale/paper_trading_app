import Link from "next/link";

import { Footer } from "@/components/home/footer";
import { Navbar } from "@/components/home/navbar";

const features = [
  {
    title: "NSE and BSE",
    description:
      "Trade stocks listed on both of India’s major exchanges from one account.",
  },
  {
    title: "₹10 lakh to start",
    description:
      "Every account opens with ₹10,00,000 in virtual money. You never deposit anything.",
  },
  {
    title: "Stocks only, for now",
    description:
      "Buying and selling shares is the best place to begin, so that’s where we’ve started.",
  },
];

const openingAccount = [
  { label: "Invested", value: "₹0" },
  { label: "Stocks held", value: "0" },
  { label: "Real money at risk", value: "₹0" },
];

export default function Home() {
  return (
    <>
      <Navbar />

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 py-16 md:grid-cols-[1.2fr_1fr] md:py-28">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-pretty sm:text-5xl md:text-balance">
              Learn to trade without risking a rupee
            </h1>
            <p className="mt-6 max-w-lg text-lg text-pretty text-muted-foreground">
              PaperFolio is a paper trading app for the Indian stock market.
              Practise buying and selling NSE and BSE stocks with virtual money.
            </p>
            <Link
              href="/sign-up"
              className="mt-8 inline-flex rounded-lg border border-brand bg-brand px-6 py-3 text-lg font-semibold text-white transition-colors hover:bg-background hover:text-brand focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              Start with ₹10 lakh
            </Link>
          </div>

          {/* What a new account looks like on day one */}
          <div className="rounded-2xl border bg-card p-6 sm:p-8">
            <p className="text-sm text-muted-foreground">
              Your virtual balance on day one
            </p>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-brand tabular-nums lg:text-5xl">
              ₹10,00,000
            </p>
            <dl className="mt-8 divide-y border-t">
              {openingAccount.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex justify-between py-4 last:pb-0"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="features" className="border-t">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <h2 className="text-3xl font-semibold tracking-tight">
              What you get
            </h2>
            <div className="mt-10 grid gap-10 md:grid-cols-3">
              {features.map(({ title, description }) => (
                <div key={title}>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-pretty text-muted-foreground">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className="bg-secondary text-secondary-foreground">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 py-16 md:grid-cols-[1fr_1.2fr] md:gap-12 md:py-24">
            <h2 className="text-3xl font-semibold tracking-tight">
              What is paper trading?
            </h2>
            <div className="max-w-xl space-y-4 text-lg text-pretty text-secondary-foreground/80">
              <p>
                It’s trading with pretend money. You pick a stock, place an
                order and watch how your portfolio does, but no real shares
                change hands.
              </p>
              <p>
                We built PaperFolio so beginners can learn how the market works
                and make their first mistakes for free, before opening a real
                trading account.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
