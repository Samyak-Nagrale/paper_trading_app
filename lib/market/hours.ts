const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** yyyy-mm-dd of the given moment in India. */
export function istDate(date: Date): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** The moment a yyyy-mm-dd day starts in India. */
export function startOfIstDay(day: string): Date {
  return new Date(`${day}T00:00:00+05:30`);
}

/**
 * Whether prices may be moving: weekdays from the 9:00 pre-open until 16:15,
 * once closing prices have settled. It doesn't know about exchange holidays, so
 * use it to pick cache lifetimes, not to tell users the market is open.
 */
export function pricesMayBeMoving(now = new Date()): boolean {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const day = ist.getUTCDay();
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  return day >= 1 && day <= 5 && minutes >= 9 * 60 && minutes <= 16 * 60 + 15;
}
