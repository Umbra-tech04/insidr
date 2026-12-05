import type { BookingErrorCode } from "@/lib/services/bookings";
import type { BookingStatus, PriceMode, Tag } from "@/lib/views";

// Shared display helpers for both the visitor and the host side. Pure, safe in Client Components.
// Every date is shown in Europe/Belgrade, the same on server and client, so there is no hydration mismatch.
const TZ = "Europe/Belgrade";
const fmt = (o: Intl.DateTimeFormatOptions, locale = "en-GB") => new Intl.DateTimeFormat(locale, { timeZone: TZ, ...o });

/** "Sat 12 Dec" */
export function dayLabel(iso: string): string {
  return fmt({ weekday: "short", day: "numeric", month: "short" }).format(new Date(iso)).replace(",", "");
}

/** "18:00" */
export function timeLabel(iso: string): string {
  return fmt({ hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

/** "2026-12-12": the Belgrade calendar day, comparable with the value of <input type="date">. */
export function dayKey(iso: string): string {
  return fmt({ year: "numeric", month: "2-digit", day: "2-digit" }, "en-CA").format(new Date(iso));
}

/** 90 → "1 h 30 min" */
export function durationLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

const TAG_LABELS: Record<Tag, string> = {
  food: "Food",
  nightlife: "Nightlife",
  history: "History",
  nature: "Nature",
  "hidden-gems": "Hidden gems",
  "art-music": "Art and music",
  wine: "Wine",
  sport: "Sport",
};
export const tagLabel = (tag: Tag): string => TAG_LABELS[tag] ?? tag;

/** "per person" | "per group" */
export const priceModeLabel = (mode: PriceMode): string => (mode === "PER_PERSON" ? "per person" : "per group");

/** What the group pays in cash: the listed price times the guests, or the flat group price. */
export function totalPrice(priceEur: number, mode: PriceMode, guests: number): number {
  return mode === "PER_PERSON" ? priceEur * guests : priceEur;
}

const STATUS_LABELS: Record<BookingStatus, string> = {
  EMAIL_PENDING: "Confirm your email",
  REQUESTED: "Waiting for the host",
  COUNTER_OFFERED: "New offer from the host",
  CONFIRMED: "Agreed",
  COMPLETED: "Done",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};
export const statusLabel = (status: BookingStatus): string => STATUS_LABELS[status];

const ERROR_TEXT: Record<BookingErrorCode, string> = {
  NOT_FOUND: "We could not find that booking or time.",
  FORBIDDEN: "This booking belongs to someone else.",
  FULL: "There are not enough places left at that time. Pick another one.",
  NOT_BOOKABLE: "That time can no longer be booked.",
  BAD_STATE: "This booking has moved on, so that step is no longer possible. Reload to see where it stands.",
  INVALID_INPUT: "Check the details you entered: name, email, group size, price or rating.",
};
/** The sentence shown to people for a BookingError code. */
export const errorText = (code: BookingErrorCode): string => ERROR_TEXT[code];
