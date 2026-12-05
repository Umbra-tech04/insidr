import { prisma } from "@/lib/db";
import { effectiveStatus, type BookingStatus } from "@/lib/domain/bookingStatus";
import { languageName } from "./languages";

// shortcut: read-only queries straight from the tables because no service offers admin lists; switch to backend admin views once there are some
// Call every function here only after requireAdmin.

export const pendingCount = () => prisma.verification.count({ where: { status: "PENDING" } });

/** The last 10 decided verifications, newest first. The schema keeps no decision time, so `sentAt` is when the host sent it. */
export async function recentDecisions() {
  const rows = await prisma.verification.findMany({
    where: { status: { not: "PENDING" } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 10,
    select: {
      id: true,
      status: true,
      decidedBy: true,
      aiConfidence: true,
      createdAt: true,
      host: { select: { name: true } },
      location: { select: { name: true } },
    },
  });
  return rows.map((v) => ({
    id: v.id,
    host: v.host.name,
    area: v.location.name,
    approved: v.status === "APPROVED",
    byAi: v.decidedBy === "AI",
    aiConfidence: v.aiConfidence,
    sentAt: v.createdAt.toISOString(),
  }));
}

/** Every host with their areas, languages, verified state, last paid day and join day. */
export async function adminHosts(now: Date) {
  const rows = await prisma.host.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      languages: true,
      createdAt: true,
      locations: { select: { location: { select: { name: true } } } },
      verifications: { where: { status: "APPROVED" }, take: 1, select: { id: true } },
      subscriptions: { orderBy: { endsAt: "desc" }, take: 1, select: { endsAt: true } },
      programs: { select: { slots: { select: { _count: { select: { bookings: { where: { hostNoShowAt: { not: null } } } } } } } } },
    },
  });
  return rows.map((h) => {
    const until = h.subscriptions[0]?.endsAt ?? null;
    return {
      id: h.id,
      name: h.name,
      areas: h.locations.map((l) => l.location.name).sort(),
      languages: h.languages.split(",").map((c) => c.trim()).filter(Boolean).map(languageName),
      verified: h.verifications.length > 0,
      paidUntil: until?.toISOString() ?? null,
      active: until !== null && until > now,
      joined: h.createdAt.toISOString(),
      missedTours: h.programs.flatMap((p) => p.slots).reduce((n, s) => n + s._count.bookings, 0),
    };
  });
}

// shortcut: the newest 200 bookings without paging; add paging when there are more
/** Bookings, newest tour first, with the status as people see it now. No tourist contact details. */
export async function adminBookings(now: Date) {
  const rows = await prisma.booking.findMany({
    orderBy: [{ slot: { startsAt: "desc" } }, { id: "asc" }],
    take: 200,
    select: {
      id: true,
      guests: true,
      status: true,
      guestNoShowAt: true,
      hostNoShowAt: true,
      slot: { select: { startsAt: true, endsAt: true, program: { select: { title: true, host: { select: { name: true } } } } } },
      counterSlot: { select: { startsAt: true, endsAt: true } },
    },
  });
  return rows.map((b) => {
    const stored = b.status as BookingStatus;
    // As in the host dashboard: an offer for another time expires by that time.
    const slot = stored === "COUNTER_OFFERED" ? (b.counterSlot ?? b.slot) : b.slot;
    return {
      id: b.id,
      startsAt: b.slot.startsAt.toISOString(),
      program: b.slot.program.title,
      host: b.slot.program.host.name,
      guests: b.guests,
      status: effectiveStatus(stored, slot, now),
      guestNoShowAt: b.guestNoShowAt?.toISOString() ?? null,
      hostNoShowAt: b.hostNoShowAt?.toISOString() ?? null,
    };
  });
}
