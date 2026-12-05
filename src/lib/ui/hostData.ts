import { cache } from "react";
import { prisma } from "@/lib/db";
import { getHostDashboard } from "@/lib/services/queries";
import { totalPrice } from "@/lib/ui/format";
import type { PriceMode } from "@/lib/views";
import { requireHostId } from "./session";

/** The signed-in host's dashboard, fetched once per request however many components ask. */
export const getDashboard = cache(async () => getHostDashboard(await requireHostId()));

// shortcut: read-only because currentPeriodEndsAt is the current period, not the last paid one; drop once the view has paidUntil
/** ISO end of the last period the host has paid for (payments queue after the current one), or null. */
export const paidUntil = cache(async (hostId: string) => {
  const { _max } = await prisma.subscriptionPeriod.aggregate({ where: { hostId }, _max: { endsAt: true } });
  return _max.endsAt?.toISOString() ?? null;
});

// shortcut: read-only query because no service lists places yet; switch to the backend's list once registerHost lands
export const listLocations = () =>
  prisma.location.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } });

// shortcut: read-only because the dashboard view has no hostReply or price mode; ask the backend to add them to HostRequestView
/** For the host's own requests: the reply they already sent and the usual total price for that group. */
export async function requestExtras(hostId: string, bookingIds: string[]) {
  const rows = await prisma.booking.findMany({
    where: { id: { in: bookingIds }, slot: { program: { hostId } } },
    select: { id: true, hostReply: true, guests: true, slot: { select: { program: { select: { priceEur: true, priceMode: true } } } } },
  });
  return new Map(
    rows.map((b) => [
      b.id,
      { hostReply: b.hostReply, usualTotal: totalPrice(b.slot.program.priceEur, b.slot.program.priceMode as PriceMode, b.guests) },
    ]),
  );
}

// shortcut: read-only because HostAgreementView has no message, meeting point or duration; ask the backend to add them
/** For the host's own agreed bookings: the guest's message and where and how long the tour is. */
export async function agreementExtras(hostId: string, bookingIds: string[]) {
  const rows = await prisma.booking.findMany({
    where: { id: { in: bookingIds }, slot: { program: { hostId } } },
    select: {
      id: true,
      message: true,
      slot: {
        select: {
          endsAt: true,
          program: {
            select: {
              meetingPoint: true,
              location: { select: { name: true } },
              stops: { orderBy: { order: "asc" }, take: 1, select: { lat: true, lng: true } },
            },
          },
        },
      },
    },
  });
  return new Map(
    rows.map((b) => [
      b.id,
      {
        message: b.message,
        endsAt: b.slot.endsAt.toISOString(),
        meetingPoint: b.slot.program.meetingPoint,
        place: b.slot.program.location.name,
        pin: meetingPin(b.slot.program.stops),
      },
    ]),
  );
}

// shortcut: the meeting point is only text, so its pin is the first stop (where the route starts); give it its own coordinates once the backend has the field
/** Where to pin the meeting point on a map, or null when the tour has no route. */
export const meetingPin = (stops: { lat: number; lng: number }[]) => (stops[0] ? { lat: stops[0].lat, lng: stops[0].lng } : null);

// shortcut: read-only and host-scoped because getProgram counts a view on every read and has no bookings; ask for a host tour view
/** One of the host's own tours with its route and upcoming times, each with its open and agreed bookings. Null if it is not theirs. */
export async function hostTour(hostId: string, programId: string, now: Date) {
  const p = await prisma.program.findFirst({
    where: { id: programId, hostId },
    select: {
      id: true,
      title: true,
      description: true,
      priceEur: true,
      priceMode: true,
      groupType: true,
      maxGuests: true,
      durationMinutes: true,
      meetingPoint: true,
      views: true,
      location: { select: { name: true } },
      stops: { orderBy: { order: "asc" }, select: { id: true, name: true, lat: true, lng: true, note: true } },
      slots: {
        where: { endsAt: { gt: now } },
        orderBy: { startsAt: "asc" },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          bookings: {
            where: { status: { in: ["REQUESTED", "COUNTER_OFFERED", "CONFIRMED"] } },
            orderBy: { createdAt: "asc" },
            select: { id: true, touristName: true, guests: true, status: true },
          },
        },
      },
    },
  });
  if (!p) return null;
  return {
    ...p,
    priceMode: p.priceMode as PriceMode,
    slots: p.slots.map((s) => ({
      id: s.id,
      startsAt: s.startsAt.toISOString(),
      endsAt: s.endsAt.toISOString(),
      bookings: s.bookings.map((b) => ({ ...b, status: b.status as "REQUESTED" | "COUNTER_OFFERED" | "CONFIRMED" })),
    })),
  };
}
