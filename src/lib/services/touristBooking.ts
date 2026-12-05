// Tourist-facing booking reads and post-trip actions: getBookingForTourist, addReview, endSlotNow.
// Every write runs in prisma.$transaction (see AGENTS.md "Database rule").
import { prisma } from "@/lib/db";
import type { BookingView, ReviewAuthor, ReviewView } from "@/lib/views";
import {
  BookingError,
  bookingInclude,
  currentStatus,
  loadById,
  loadByToken,
  relevantSlot,
  TX_OPTIONS,
} from "./bookingCore";
import { canReportNoShow } from "./noShow";

export async function getBookingForTourist(token: string, now: Date = new Date()): Promise<BookingView> {
  const b = await prisma.booking.findUnique({
    where: { token },
    include: { ...bookingInclude, reviews: true },
  });
  if (!b) throw new BookingError("NOT_FOUND", "Booking not found");

  const status = currentStatus(b, now);
  const { program } = b.slot;
  const { host } = program;
  const iso = (s: { id: string; startsAt: Date; endsAt: Date }) => ({
    id: s.id,
    startsAt: s.startsAt.toISOString(),
    endsAt: s.endsAt.toISOString(),
  });
  const reviewView = (author: ReviewAuthor, authorName: string): ReviewView | null => {
    const r = b.reviews.find((x) => x.author === author);
    return r ? { id: r.id, author, rating: r.rating, text: r.text, authorName } : null;
  };
  const cancellable = status === "REQUESTED" || status === "COUNTER_OFFERED" || status === "CONFIRMED";
  const tourist = reviewView("TOURIST", b.touristName);

  return {
    id: b.id,
    token: b.token,
    status,
    createdAt: b.createdAt.toISOString(),
    program: {
      id: program.id,
      title: program.title,
      meetingPoint: status === "CONFIRMED" ? program.meetingPoint : "",
      durationMinutes: program.durationMinutes,
      priceEur: program.priceEur,
      priceMode: program.priceMode as BookingView["program"]["priceMode"],
      groupType: program.groupType as BookingView["program"]["groupType"],
    },
    host: { id: host.id, name: host.name, photoUrl: host.photoUrl },
    slot: iso(b.slot),
    guests: b.guests,
    message: b.message,
    touristName: b.touristName,
    touristEmail: b.touristEmail,
    touristPhone: b.touristPhone,
    counterOffer:
      status === "COUNTER_OFFERED" ? { slot: b.counterSlot ? iso(b.counterSlot) : null, priceEur: b.counterPriceEur } : null,
    finalPriceEur: status === "CONFIRMED" || status === "COMPLETED" ? b.finalPriceEur : null,
    hostReply: b.hostReply,
    contact: status === "CONFIRMED" ? { hostPhone: host.phone, hostEmail: host.email } : null,
    reviews: { tourist, host: reviewView("HOST", host.name) },
    canCancel: cancellable && now < relevantSlot(b).startsAt,
    noShow: { guest: b.guestNoShowAt !== null, host: b.hostNoShowAt !== null },
    // A guest who reported that the host did not come has no tour to review.
    canReview: status === "COMPLETED" && tourist === null && b.hostNoShowAt === null,
    canReportNoShow: canReportNoShow(b, "TOURIST", tourist !== null, now),
  };
}

export const MAX_REVIEW_LENGTH = 2000;

export async function addReview(
  by: { hostId: string } | { token: string },
  bookingId: string,
  rating: number,
  text: string,
  now: Date = new Date(),
): Promise<void> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new BookingError("INVALID_INPUT", "Rating must be an integer from 1 to 5");
  }
  if (text.length > MAX_REVIEW_LENGTH) {
    throw new BookingError("INVALID_INPUT", `A review can be at most ${MAX_REVIEW_LENGTH} characters`);
  }
  await prisma.$transaction(async (tx) => {
    let author: "TOURIST" | "HOST";
    let booking;
    if ("token" in by) {
      booking = await loadByToken(tx, by.token);
      if (!booking) throw new BookingError("NOT_FOUND", "Booking not found");
      if (booking.id !== bookingId) throw new BookingError("FORBIDDEN", "Token does not belong to this booking");
      author = "TOURIST";
    } else {
      booking = await loadById(tx, bookingId);
      if (!booking) throw new BookingError("NOT_FOUND", "Booking not found");
      if (booking.slot.program.hostId !== by.hostId) throw new BookingError("FORBIDDEN", "Not your booking");
      author = "HOST";
    }
    if (currentStatus(booking, now) !== "COMPLETED") {
      throw new BookingError("BAD_STATE", "Only a completed booking can be reviewed");
    }
    if ((author === "TOURIST" ? booking.hostNoShowAt : booking.guestNoShowAt) !== null) {
      throw new BookingError("BAD_STATE", "You reported a no-show for this booking, so there is nothing to review");
    }
    const existing = await tx.review.findUnique({ where: { bookingId_author: { bookingId, author } } });
    if (existing) throw new BookingError("BAD_STATE", "Already reviewed");
    await tx.review.create({ data: { bookingId, author, rating, text } });
  }, TX_OPTIONS);
}

/**
 * Dev tool: moves the booking onto a new slot of the same program that ended at `now`, so the booking
 * becomes COMPLETED and can be reviewed. The original slot and its other requests stay unchanged.
 */
export async function endSlotNow(hostId: string, bookingId: string, now: Date = new Date()): Promise<void> {
  if (process.env.DEV_TOOLS !== "true") throw new BookingError("FORBIDDEN", "Dev tools are disabled");
  await prisma.$transaction(async (tx) => {
    const booking = await loadById(tx, bookingId);
    if (!booking) throw new BookingError("NOT_FOUND", "Booking not found");
    const { program } = booking.slot;
    if (program.hostId !== hostId) throw new BookingError("FORBIDDEN", "Not your booking");
    if (currentStatus(booking, now) !== "CONFIRMED") {
      throw new BookingError("BAD_STATE", "Only a confirmed booking can be ended");
    }
    const ended = await tx.slot.create({
      data: {
        programId: program.id,
        startsAt: new Date(now.getTime() - program.durationMinutes * 60_000),
        endsAt: now,
      },
    });
    await tx.booking.update({ where: { id: booking.id }, data: { slotId: ended.id } });
  }, TX_OPTIONS);
}
