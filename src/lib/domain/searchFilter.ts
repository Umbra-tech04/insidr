export const APP_TIME_ZONE = "Europe/Belgrade";
export const SEARCH_DATE_PATTERN = /^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export type SlotFilter = { date?: string; guests?: number };

export function appDay(d: Date): string {
  const parts = dayFormatter.formatToParts(d);
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${year.padStart(4, "0")}-${month}-${day}`;
}

function isCalendarDate(date: string): boolean {
  if (typeof date !== "string" || !SEARCH_DATE_PATTERN.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  // Parsing can roll dates such as February 30 into the next month.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(`${date}T`);
}

export function slotFilterError({ date, guests }: SlotFilter): string | null {
  if (date !== undefined && !isCalendarDate(date)) {
    return "Date must be a valid calendar date in YYYY-MM-DD format.";
  }
  if (guests !== undefined && (!Number.isInteger(guests) || guests <= 0)) {
    return "Guests must be a positive integer.";
  }
  return null;
}

export function matchesSlotFilter(
  { startsAt, spotsLeft }: { startsAt: Date | string; spotsLeft: number },
  { date, guests }: SlotFilter,
): boolean {
  return (guests === undefined || spotsLeft >= guests)
    && (date === undefined || appDay(typeof startsAt === "string" ? new Date(startsAt) : startsAt) === date);
}
