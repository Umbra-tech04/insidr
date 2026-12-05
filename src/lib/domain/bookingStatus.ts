import type { Interval } from "./slots";

/**
 * Booking lifecycle. Stored as a string column (SQLite has no enums).
 * EXPIRED and COMPLETED are also derived on read by effectiveStatus, never by a background job.
 */
export type BookingStatus =
  | "EMAIL_PENDING"
  | "REQUESTED"
  | "COUNTER_OFFERED"
  | "CONFIRMED"
  | "COMPLETED"
  | "DECLINED"
  | "CANCELLED"
  | "EXPIRED";

/**
 * Derives the status to show on read, without any background job.
 * The caller passes the relevant slot: for COUNTER_OFFERED this is the slot the
 * counter offer is for, otherwise the booking's own slot.
 */
export function effectiveStatus(
  stored: BookingStatus,
  slot: Interval,
  now: Date,
): BookingStatus {
  switch (stored) {
    case "EMAIL_PENDING":
    case "REQUESTED":
    case "COUNTER_OFFERED":
      return now >= slot.startsAt ? "EXPIRED" : stored;
    case "CONFIRMED":
      return now >= slot.endsAt ? "COMPLETED" : stored;
    default:
      return stored;
  }
}
