// Shared helpers for the booking services (bookings.ts, bookingRequest.ts, touristBooking.ts).
import type { Prisma } from "@/generated/prisma/client";
import { effectiveStatus, type BookingStatus } from "@/lib/domain/bookingStatus";
import { canConfirm, type GroupType } from "@/lib/domain/capacity";
import { roundEur } from "@/lib/domain/pricing";
import type { Interval } from "@/lib/domain/slots";

export type BookingErrorCode = "NOT_FOUND" | "FORBIDDEN" | "FULL" | "NOT_BOOKABLE" | "BAD_STATE" | "INVALID_INPUT";

/** Domain error with a stable code; the UI translates the code, the message is English for logs. */
export class BookingError extends Error {
  constructor(
    public readonly code: BookingErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BookingError";
  }
}

export type Tx = Prisma.TransactionClient;

/** Transactions are queued on the single SQLite connection; give waiting ones enough time. */
export const TX_OPTIONS = { maxWait: 10_000, timeout: 10_000 };

/** Requests that are still open: they never count toward capacity. */
export const PENDING: BookingStatus[] = ["EMAIL_PENDING", "REQUESTED", "COUNTER_OFFERED"];

export const bookingInclude = {
  slot: { include: { program: { include: { host: true } } } },
  counterSlot: true,
} as const;

export type LoadedBooking = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;
export type LoadedProgram = LoadedBooking["slot"]["program"];

export function loadById(tx: Tx, id: string) {
  return tx.booking.findUnique({ where: { id }, include: bookingInclude });
}

export function loadByToken(tx: Tx, token: string) {
  return tx.booking.findUnique({ where: { token }, include: bookingInclude });
}

/** The slot that decides expiry: the offered one for a counter offer with a new slot. */
export function relevantSlot(b: LoadedBooking): Interval {
  return b.status === "COUNTER_OFFERED" && b.counterSlot ? b.counterSlot : b.slot;
}

/** The status to act on: the stored status with EXPIRED/COMPLETED derived for `now`. */
export function currentStatus(b: LoadedBooking, now: Date): BookingStatus {
  return effectiveStatus(b.status as BookingStatus, relevantSlot(b), now);
}

/** Total price of an agreement: per-person price x guests, or the group price. */
export function totalPrice(program: { priceMode: string; priceEur: number }, guests: number): number {
  return roundEur(program.priceMode === "PER_GROUP" ? program.priceEur : program.priceEur * guests);
}

/** Capacity check against CONFIRMED bookings only; call it inside the writing transaction. */
export async function hasRoom(
  tx: Tx,
  program: { groupType: string; maxGuests: number },
  slotId: string,
  guests: number,
): Promise<boolean> {
  const confirmed = await tx.booking.aggregate({
    where: { slotId, status: "CONFIRMED" },
    _sum: { guests: true },
    _count: true,
  });
  return canConfirm(
    { groupType: program.groupType as GroupType, maxGuests: program.maxGuests },
    confirmed._sum.guests ?? 0,
    confirmed._count,
    guests,
  );
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Belgrade",
  dateStyle: "medium",
  timeStyle: "short",
  hourCycle: "h23",
});

/** Slot time for mail texts, in Europe/Belgrade, e.g. "10 Dec 2026, 10:00". */
export const when = (d: Date) => dateFormat.format(d);

export const touristLink = (token: string) => `/b/${token}`;
export const HOST_LINK = "/host";
