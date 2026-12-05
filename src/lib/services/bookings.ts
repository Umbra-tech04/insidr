// Booking service (B3): request, agreement, cancellation. Every write runs in prisma.$transaction
// and every mail is sent with the transaction client (see AGENTS.md "Database rule").
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { effectiveStatus, type BookingStatus } from "@/lib/domain/bookingStatus";
import { canConfirm, type GroupType } from "@/lib/domain/capacity";
import { isBookable, type Interval } from "@/lib/domain/slots";
import { sendMail } from "./mail";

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

export type HostAction =
  | { kind: "ACCEPT" }
  | { kind: "DECLINE"; reply?: string }
  | { kind: "COUNTER"; slotId?: string; priceEur?: number; reply?: string };

type Tx = Prisma.TransactionClient;

// Transactions are queued on the single SQLite connection; give waiting ones enough time.
const TX_OPTIONS = { maxWait: 10_000, timeout: 10_000 };

const PENDING: BookingStatus[] = ["EMAIL_PENDING", "REQUESTED", "COUNTER_OFFERED"];

const bookingInclude = {
  slot: { include: { program: { include: { host: true } } } },
  counterSlot: true,
} as const;

type LoadedBooking = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;
type Program = LoadedBooking["slot"]["program"];

function loadById(tx: Tx, id: string) {
  return tx.booking.findUnique({ where: { id }, include: bookingInclude });
}

function loadByToken(tx: Tx, token: string) {
  return tx.booking.findUnique({ where: { token }, include: bookingInclude });
}

/** The slot that decides expiry: the offered one for a counter offer with a new slot. */
function relevantSlot(b: LoadedBooking): Interval {
  return b.status === "COUNTER_OFFERED" && b.counterSlot ? b.counterSlot : b.slot;
}

function currentStatus(b: LoadedBooking, now: Date): BookingStatus {
  return effectiveStatus(b.status as BookingStatus, relevantSlot(b), now);
}

/** Total price of an agreement: per-person price x guests, or the group price. */
function totalPrice(program: Program, guests: number): number {
  return program.priceMode === "PER_GROUP" ? program.priceEur : program.priceEur * guests;
}

async function hasRoom(tx: Tx, program: Program, slotId: string, guests: number): Promise<boolean> {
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
});
const when = (d: Date) => dateFormat.format(d);
const touristLink = (token: string) => `/b/${token}`;
const HOST_LINK = "/host";

/** A private slot allows one agreement: decline every other pending request for it, with a mail each. */
async function declineOthersOnPrivateSlot(tx: Tx, program: Program, slotId: string, keepId: string) {
  if (program.groupType !== "PRIVATE") return;
  const others = await tx.booking.findMany({
    where: { slotId, id: { not: keepId }, status: { in: PENDING } },
  });
  for (const o of others) {
    await tx.booking.update({ where: { id: o.id }, data: { status: "DECLINED" } });
    await sendMail(
      o.touristEmail,
      `This time slot is no longer available – ${program.title}`,
      `Sorry, the time slot you asked for (${program.title}) has just been booked by another guest. You can pick another time on the program page.`,
      touristLink(o.token),
      tx,
    );
  }
}

async function confirm(tx: Tx, b: LoadedBooking, slotId: string, finalPriceEur: number) {
  const program = b.slot.program;
  await tx.booking.update({
    where: { id: b.id },
    data: { status: "CONFIRMED", slotId, finalPriceEur, counterSlotId: null },
  });
  await declineOthersOnPrivateSlot(tx, program, slotId, b.id);
}

export async function hostRespond(
  hostId: string,
  bookingId: string,
  action: HostAction,
  now: Date = new Date(),
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const b = await loadById(tx, bookingId);
    if (!b) throw new BookingError("NOT_FOUND", "Booking not found.");
    const program = b.slot.program;
    if (program.hostId !== hostId) throw new BookingError("FORBIDDEN", "This booking belongs to another host.");
    const status = currentStatus(b, now);

    if (action.kind === "ACCEPT") {
      if (status !== "REQUESTED") throw new BookingError("BAD_STATE", `Cannot accept a ${status} booking.`);
      if (!(await hasRoom(tx, program, b.slotId, b.guests))) {
        throw new BookingError("FULL", "The time slot has no room for this party.");
      }
      const price = totalPrice(program, b.guests);
      await confirm(tx, b, b.slotId, price);
      await sendMail(
        b.touristEmail,
        `Your booking is confirmed – ${program.title}`,
        `${program.host.name} accepted your request for ${program.title} on ${when(b.slot.startsAt)}. ` +
          `Meeting point: ${program.meetingPoint}. Guests: ${b.guests}. Total: €${price}, pay in cash on site.`,
        touristLink(b.token),
        tx,
      );
      return;
    }

    if (action.kind === "DECLINE") {
      if (status !== "REQUESTED" && status !== "COUNTER_OFFERED") {
        throw new BookingError("BAD_STATE", `Cannot decline a ${status} booking.`);
      }
      await tx.booking.update({
        where: { id: b.id },
        data: { status: "DECLINED", hostReply: action.reply ?? b.hostReply },
      });
      await sendMail(
        b.touristEmail,
        `Your booking request was declined – ${program.title}`,
        `${program.host.name} cannot host you for ${program.title} on ${when(b.slot.startsAt)}.` +
          (action.reply ? ` Message from the host: ${action.reply}` : ""),
        touristLink(b.token),
        tx,
      );
      return;
    }

    // COUNTER
    if (status !== "REQUESTED") throw new BookingError("BAD_STATE", `Cannot counter a ${status} booking.`);
    const { slotId, priceEur, reply } = action;
    if (slotId === undefined && priceEur === undefined) {
      throw new BookingError("INVALID_INPUT", "A counter offer needs a new time slot or a new price.");
    }
    if (priceEur !== undefined && !(priceEur > 0)) {
      throw new BookingError("INVALID_INPUT", "The counter price must be greater than zero.");
    }
    let counterSlot: Interval | null = null;
    if (slotId !== undefined) {
      if (slotId === b.slotId) throw new BookingError("INVALID_INPUT", "The counter slot must differ from the requested one.");
      const slot = await tx.slot.findUnique({ where: { id: slotId } });
      if (!slot || slot.programId !== program.id) {
        throw new BookingError("INVALID_INPUT", "The counter slot must belong to the same program.");
      }
      if (!isBookable(slot, true, now)) throw new BookingError("NOT_BOOKABLE", "The counter slot is in the past.");
      if (!(await hasRoom(tx, program, slot.id, b.guests))) {
        throw new BookingError("FULL", "The counter slot has no room for this party.");
      }
      counterSlot = slot;
    }
    await tx.booking.update({
      where: { id: b.id },
      data: {
        status: "COUNTER_OFFERED",
        counterSlotId: slotId ?? null,
        counterPriceEur: priceEur ?? null,
        hostReply: reply ?? null,
      },
    });
    const changes = [
      counterSlot ? `time: ${when(counterSlot.startsAt)}` : null,
      priceEur !== undefined ? `total price: €${priceEur}` : null,
    ].filter(Boolean);
    await sendMail(
      b.touristEmail,
      `${program.host.name} suggested a change – ${program.title}`,
      `${program.host.name} suggested a change to your request for ${program.title} (${changes.join(", ")}).` +
        (reply ? ` Message from the host: ${reply}` : "") +
        " Open your booking to accept or cancel it.",
      touristLink(b.token),
      tx,
    );
  }, TX_OPTIONS);
}

export async function touristAcceptCounter(token: string, now: Date = new Date()): Promise<void> {
  const outcome = await prisma.$transaction(async (tx) => {
    const b = await loadByToken(tx, token);
    if (!b) throw new BookingError("NOT_FOUND", "Booking not found.");
    const status = currentStatus(b, now);
    if (status !== "COUNTER_OFFERED") throw new BookingError("BAD_STATE", `Cannot accept a counter offer on a ${status} booking.`);
    const program = b.slot.program;
    const target = b.counterSlot ?? b.slot;

    if (!(await hasRoom(tx, program, target.id, b.guests))) {
      // The decline is kept (committed) and reported to the caller as FULL after the transaction.
      await tx.booking.update({ where: { id: b.id }, data: { status: "DECLINED" } });
      await sendMail(
        b.touristEmail,
        `This time slot is no longer available – ${program.title}`,
        `Sorry, the time slot offered for ${program.title} has been booked in the meantime, so your request was closed.`,
        touristLink(b.token),
        tx,
      );
      return "FULL" as const;
    }

    const price = b.counterPriceEur ?? totalPrice(program, b.guests);
    await confirm(tx, b, target.id, price);
    await sendMail(
      program.host.email,
      `Counter offer accepted – ${program.title}`,
      `${b.touristName} accepted your counter offer for ${program.title} on ${when(target.startsAt)}. Guests: ${b.guests}. Total: €${price}.`,
      HOST_LINK,
      tx,
    );
    return "CONFIRMED" as const;
  }, TX_OPTIONS);

  if (outcome === "FULL") throw new BookingError("FULL", "The offered time slot has no room any more.");
}

export async function cancel(
  by: { hostId: string } | { token: string },
  bookingId: string,
  now: Date = new Date(),
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if ("token" in by) {
      const owner = await tx.booking.findUnique({ where: { token: by.token }, select: { id: true } });
      if (!owner) throw new BookingError("NOT_FOUND", "Booking not found.");
      if (owner.id !== bookingId) throw new BookingError("FORBIDDEN", "This token belongs to another booking.");
    }
    const b = await loadById(tx, bookingId);
    if (!b) throw new BookingError("NOT_FOUND", "Booking not found.");
    const program = b.slot.program;
    const byHost = "hostId" in by;
    if (byHost && program.hostId !== by.hostId) throw new BookingError("FORBIDDEN", "This booking belongs to another host.");

    const status = currentStatus(b, now);
    const allowed: BookingStatus[] = byHost ? ["CONFIRMED"] : ["REQUESTED", "COUNTER_OFFERED", "CONFIRMED"];
    if (!allowed.includes(status) || now >= relevantSlot(b).startsAt) {
      throw new BookingError("BAD_STATE", `Cannot cancel a ${status} booking now.`);
    }

    await tx.booking.update({ where: { id: b.id }, data: { status: "CANCELLED" } });
    if (byHost) {
      await sendMail(
        b.touristEmail,
        `Your booking was cancelled – ${program.title}`,
        `${program.host.name} had to cancel ${program.title} on ${when(b.slot.startsAt)}. Sorry for the inconvenience.`,
        touristLink(b.token),
        tx,
      );
    } else {
      await sendMail(
        program.host.email,
        `Booking cancelled by the guest – ${program.title}`,
        `${b.touristName} cancelled the booking for ${program.title} on ${when(b.slot.startsAt)} (${b.guests} guests).`,
        HOST_LINK,
        tx,
      );
    }
  }, TX_OPTIONS);
}
