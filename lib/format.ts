import Decimal from "decimal.js";

// Display only. Do the arithmetic with Decimal first, then format the result.

type Numeric = Decimal.Value;

const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const wholeNumber = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});
const compact = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 2,
});
const twoDecimals = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const NO_VALUE = "–";

export function formatRupees(value: Numeric | null) {
  if (value === null) return NO_VALUE;
  return rupees.format(new Decimal(value).toNumber());
}

function sign(value: Decimal) {
  if (value.toDecimalPlaces(2).isZero()) return "";
  return value.isNegative() ? "−" : "+";
}

export function formatSignedRupees(value: Numeric | null) {
  if (value === null) return NO_VALUE;
  const amount = new Decimal(value);
  return sign(amount) + rupees.format(amount.abs().toNumber());
}

export function formatSignedPercent(value: Numeric | null) {
  if (value === null) return NO_VALUE;
  const amount = new Decimal(value);
  return `${sign(amount)}${twoDecimals.format(amount.abs().toNumber())}%`;
}

export function formatNumber(value: Numeric | null) {
  if (value === null) return NO_VALUE;
  return twoDecimals.format(new Decimal(value).toNumber());
}

export function formatQuantity(value: number) {
  return wholeNumber.format(value);
}

/** 1382103 -> 13.82L */
export function formatCompact(value: number | null) {
  return value === null ? NO_VALUE : compact.format(value);
}

/** 894391.23 -> ₹8,94,391 Cr */
export function formatCrores(value: Numeric | null) {
  if (value === null) return NO_VALUE;
  return `₹${wholeNumber.format(new Decimal(value).toNumber())} Cr`;
}

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
});

export function formatDate(value: Date | string) {
  return dateFormat.format(new Date(value));
}

export function formatDateTime(value: Date | string) {
  const date = new Date(value);
  return `${dateFormat.format(date)}, ${timeFormat.format(date)}`;
}
