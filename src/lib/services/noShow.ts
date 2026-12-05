// "Did not show up" reports. Either side of an agreed tour can report the other once the tour should have started.
// Every write runs in prisma.$transaction (see AGENTS.md "Database rule").
import { prisma } from "@/lib/db";
import { BookingError, HOST_LINK, loadById, loadByToken, touristLink, TX_OPTIONS, when, type LoadedBooking } from "./bookingCore";
import { sendMail } from "./mail";

/** A report is open for an agreed (stored CONFIRMED) booking from the tour's start, once per side, unless that side already left a review. */
export function canReportNoShow(
  b: Pick<LoadedBooking, "status" | "guestNoShowAt" | "hostNoShowAt"> & { slot: { startsAt: Date } },
  by: "HOST" | "TOURIST",
  reviewed: boolean,
  now: Date,
): boolean {
  const already = by === "HOST" ? b.guestNoShowAt : b.hostNoShowAt;
  return b.status === "CONFIRMED" && now >= b.slot.startsAt && already === null && !reviewed;
}

/** The host reports the guest, or the guest (by token) reports the host. The other side gets a mail. */
export async function reportNoShow(
  by: { hostId: string } | { token: string },
  bookingId: string,
  now: Date = new Date(),
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const byHost = "hostId" in by;
    const b = byHost ? await loadById(tx, bookingId) : await loadByToken(tx, by.token);
    if (!b) throw new BookingError("NOT_FOUND", "Booking not found.");
    if (b.id !== bookingId) throw new BookingError("FORBIDDEN", "This token belongs to another booking.");
    const { program } = b.slot;
    if (byHost && program.hostId !== by.hostId) throw new BookingError("FORBIDDEN", "This booking belongs to another host.");

    const author = byHost ? "HOST" : "TOURIST";
    const review = await tx.review.findUnique({ where: { bookingId_author: { bookingId, author } } });
    if (!canReportNoShow(b, author, review !== null, now)) {
      throw new BookingError("BAD_STATE", "A no-show can be reported once, for an agreed tour that has started and that you have not reviewed.");
    }

    await tx.booking.update({ where: { id: b.id }, data: byHost ? { guestNoShowAt: now } : { hostNoShowAt: now } });
    if (byHost) {
      await sendMail(
        b.touristEmail,
        `Reported: you did not show up – ${program.title}`,
        `${program.host.name} reported that you did not come to ${program.title} on ${when(b.slot.startsAt)}. Hosts see how many agreed tours a guest missed.`,
        touristLink(b.token),
        tx,
      );
    } else {
      await sendMail(
        program.host.email,
        `Reported: you did not show up – ${program.title}`,
        `${b.touristName} reported that you did not come to ${program.title} on ${when(b.slot.startsAt)}. Guests see how many agreed tours a host missed.`,
        HOST_LINK,
        tx,
      );
    }
  }, TX_OPTIONS);
}
