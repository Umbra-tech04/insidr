import { prisma } from "@/lib/db";

// shortcut: read-only counts straight from the tables because no service offers admin numbers; switch to a backend admin view once there is one
/** The numbers at the top of the admin page. Call only after requireAdmin. */
export async function adminStats(now: Date) {
  const [pending, hosts, verified, paying, bookings, waiting, reviews] = await Promise.all([
    prisma.verification.count({ where: { status: "PENDING" } }),
    prisma.host.count(),
    prisma.host.count({ where: { verifications: { some: { status: "APPROVED" } } } }),
    // Same rule as paidUntil: the last period paid for ends after now (queued periods follow on without a gap).
    prisma.host.count({ where: { subscriptions: { some: { endsAt: { gt: now } } } } }),
    prisma.booking.count({ where: { status: { in: ["CONFIRMED", "COMPLETED"] } } }),
    // Expired is never stored (it is derived from the slot), so the count leaves out requests whose time has passed.
    prisma.booking.count({
      where: {
        OR: [
          { status: "REQUESTED", slot: { startsAt: { gt: now } } },
          { status: "COUNTER_OFFERED", counterSlotId: null, slot: { startsAt: { gt: now } } },
          { status: "COUNTER_OFFERED", counterSlot: { startsAt: { gt: now } } },
        ],
      },
    }),
    prisma.review.aggregate({ where: { author: "TOURIST" }, _count: true, _avg: { rating: true } }),
  ]);
  return { pending, hosts, verified, paying, bookings, waiting, reviews: reviews._count, avgRating: reviews._avg.rating };
}
