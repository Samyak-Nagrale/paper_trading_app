"use client";

import Decimal from "decimal.js";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { getTradeQuote, placeOrder } from "@/actions/trade";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatQuantity, formatRupees } from "@/lib/format";
import type { Exchange, Quote } from "@/lib/market/types";
import { MAX_ORDER_QUANTITY, type OrderSide } from "@/lib/trading/rules";
import { cn } from "@/lib/utils";

const NETWORK_ERROR =
  "We couldn’t reach the server. Try again. An order never goes through twice.";

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="flex-1 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function checkQuantity(
  text: string,
  side: OrderSide,
  owned: number,
  affordable: number,
): string | null {
  if (!/^\d+$/.test(text) || Number(text) < 1) {
    return "Enter a whole number of shares.";
  }
  const quantity = Number(text);
  if (quantity > MAX_ORDER_QUANTITY) {
    return `One order can have up to ${formatQuantity(MAX_ORDER_QUANTITY)} shares.`;
  }
  if (side === "SELL" && quantity > owned) {
    return `You own ${formatQuantity(owned)} on this exchange.`;
  }
  if (side === "BUY" && quantity > affordable) {
    return `Your cash covers up to ${formatQuantity(affordable)}.`;
  }
  return null;
}

type Review = {
  price: string;
  /** Made once per review, so confirming twice can't trade twice. */
  idempotencyKey: string;
  message: string | null;
};

export function OrderForm({
  symbol,
  companyName,
  quotes,
  cash,
  owned,
  lastTraded,
  initialSide,
  initialExchange,
}: {
  symbol: string;
  companyName: string;
  quotes: Quote[];
  cash: string;
  owned: Record<Exchange, number>;
  lastTraded: string | null;
  initialSide: OrderSide;
  initialExchange: Exchange;
}) {
  const router = useRouter();
  const [side, setSide] = useState(initialSide);
  const [exchange, setExchange] = useState(initialExchange);
  const [quantityText, setQuantityText] = useState("1");
  const [problem, setProblem] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const price = quotes.find((quote) => quote.exchange === exchange)!.price;
  const affordable = new Decimal(cash).div(price).floor().toNumber();
  const quantity = /^\d{1,9}$/.test(quantityText) ? Number(quantityText) : 0;
  const invalid = checkQuantity(
    quantityText,
    side,
    owned[exchange],
    affordable,
  );
  const verb = side === "BUY" ? "Buy" : "Sell";
  const totalLabel = side === "BUY" ? "Estimated cost" : "Estimated proceeds";
  const totalAt = (at: string) =>
    formatRupees(new Decimal(at).times(quantity));

  const startReview = () => {
    if (invalid) {
      setProblem(invalid);
      return;
    }
    setProblem(null);
    startTransition(async () => {
      try {
        const quote = await getTradeQuote({ symbol, exchange });
        if (!quote.ok) {
          setProblem(quote.message);
          return;
        }
        setReview({
          price: quote.price,
          idempotencyKey: crypto.randomUUID(),
          message: null,
        });
        setOpen(true);
      } catch {
        setProblem(NETWORK_ERROR);
      }
    });
  };

  const confirm = () => {
    if (!review) return;
    startTransition(async () => {
      try {
        const result = await placeOrder({
          symbol,
          exchange,
          side,
          quantity,
          reviewedPrice: review.price,
          idempotencyKey: review.idempotencyKey,
        });
        if (!result.ok) {
          setReview({
            ...review,
            price: result.newPrice ?? review.price,
            message: result.message,
          });
          return;
        }
        setOpen(false);
        setQuantityText("1");
        toast.success(
          `${side === "BUY" ? "Bought" : "Sold"} ${formatQuantity(quantity)} ${symbol} at ${formatRupees(result.price)}`,
        );
        router.refresh();
      } catch {
        setReview({ ...review, message: NETWORK_ERROR });
      }
    });
  };

  return (
    <section
      id="trade"
      aria-label={`Trade ${companyName}`}
      className="rounded-2xl border bg-card p-4 sm:p-6"
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          startReview();
        }}
      >
        <Choice
          label="Buy or sell"
          value={side}
          onChange={(next) => {
            setSide(next);
            setProblem(null);
          }}
          options={[
            { value: "BUY", label: "Buy" },
            { value: "SELL", label: "Sell" },
          ]}
        />

        {quotes.length > 1 && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium">Exchange</span>
            <div className="w-36">
              <Choice
                label="Exchange"
                value={exchange}
                onChange={(next) => {
                  setExchange(next);
                  setProblem(null);
                }}
                options={quotes.map((quote) => ({
                  value: quote.exchange,
                  label: quote.exchange,
                }))}
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              inputMode="numeric"
              autoComplete="off"
              maxLength={9}
              value={quantityText}
              onChange={(event) => {
                setQuantityText(event.target.value.trim());
                setProblem(null);
              }}
              aria-invalid={problem ? true : undefined}
              aria-describedby="quantity-help"
              className="w-36 rounded-lg border-border bg-background text-right tabular-nums"
            />
          </div>
          <p
            id="quantity-help"
            role={problem ? "alert" : undefined}
            className={cn(
              "mt-2 text-right text-xs",
              problem ? "text-loss" : "text-muted-foreground",
            )}
          >
            {problem ??
              (side === "BUY"
                ? `Your cash covers up to ${formatQuantity(affordable)}`
                : `You own ${formatQuantity(owned[exchange])} on ${exchange}`)}
          </p>
        </div>

        <dl className="space-y-3 border-t pt-4">
          <Row label="Market price" value={formatRupees(price)} />
          <Row label={totalLabel} value={quantity ? totalAt(price) : "–"} />
          <Row label="Cash available" value={formatRupees(cash)} />
        </dl>

        <Button
          type="submit"
          size="lg"
          disabled={pending || (side === "SELL" && owned[exchange] === 0)}
          className="h-11 w-full rounded-lg text-base font-semibold"
        >
          {pending && !open ? "Getting the latest price…" : "Review order"}
        </Button>
        <p className="text-xs text-muted-foreground">
          {lastTraded && `Last traded ${lastTraded}. `}
          Orders are simulated with virtual money and fill at the latest market
          price.
        </p>
      </form>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!pending) setOpen(next);
        }}
      >
        {review && (
          <DialogContent className="rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                {verb} {companyName}?
              </DialogTitle>
              <DialogDescription>
                {side === "BUY"
                  ? "This uses virtual money from your account."
                  : "The virtual money goes back into your account."}
              </DialogDescription>
            </DialogHeader>
            <dl className="space-y-3">
              <Row label="Stock" value={`${symbol} on ${exchange}`} />
              <Row label="Quantity" value={formatQuantity(quantity)} />
              <Row label="Market price" value={formatRupees(review.price)} />
              <div className="border-t pt-3">
                <Row label={totalLabel} value={totalAt(review.price)} />
              </div>
            </dl>
            {review.message && (
              <p role="alert" className="text-sm text-loss">
                {review.message}
              </p>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                size="lg"
                className="rounded-lg"
                disabled={pending}
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                size="lg"
                className="rounded-lg"
                disabled={pending}
                onClick={confirm}
              >
                {pending
                  ? "Placing order…"
                  : `${verb} ${formatQuantity(quantity)} ${quantity === 1 ? "share" : "shares"}`}
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
