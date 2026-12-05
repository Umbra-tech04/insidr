// Calendar days as "YYYY-MM-DD" keys, built from year/month/day numbers in UTC so no time zone can shift a day.

const pad = (n: number) => String(n).padStart(2, "0");
const fromUTC = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};
/** "2026-12-05" → [2026, 12, 5] */
export const parts = (key: string) => key.split("-").map(Number) as [number, number, number];

export function addDays(key: string, n: number): string {
  const [y, m, d] = parts(key);
  return fromUTC(Date.UTC(y, m - 1, d + n));
}

/** [year, month] moved by n months; month is 1-12. */
export function shiftMonth(y: number, m: number, n: number): [number, number] {
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return [d.getUTCFullYear(), d.getUTCMonth() + 1];
}

/** The days of a month, preceded by nulls so that index 0 is a Monday. */
export function monthGrid(y: number, m: number): (string | null)[] {
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`)];
}

const title = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
/** "December 2026" */
export const monthTitle = (y: number, m: number) => title.format(Date.UTC(y, m - 1, 1));

const full = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** "Saturday 12 December 2026", for screen readers. */
export const fullDate = (key: string) => {
  const [y, m, d] = parts(key);
  return full.format(Date.UTC(y, m - 1, d)).replace(",", "");
};
