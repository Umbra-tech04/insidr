import { prisma } from "@/lib/db";
import type { Plan } from "@/lib/domain/plans";
import { monthlyPrice } from "@/lib/domain/pricing";
import { BookingError, TX_OPTIONS } from "./bookingCore";

export const PERIOD_DAYS = 30;

const DAY_MS = 86_400_000;

/** When the next paid period would start: after everything already paid for (active or queued), never in the past. */
export function nextPeriodStart(periods: { endsAt: Date }[], now: Date): Date {
  let startsAt = now;
  for (const period of periods) {
    if (period.endsAt > startsAt) startsAt = period.endsAt;
  }
  return startsAt;
}

export async function simulatePayment(hostId: string, plan: Plan, now = new Date()): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const host = await tx.host.findUnique({
      where: { id: hostId },
      include: { subscriptions: true },
    });
    if (!host) throw new BookingError("NOT_FOUND", "Host not found.");

    const periods = host.subscriptions.map((period) => ({ ...period, plan: period.plan as Plan }));
    // Start after everything already paid for (active or queued), so repeat payments never overlap.
    const startsAt = nextPeriodStart(periods, now);

    await tx.subscriptionPeriod.create({
      data: {
        hostId,
        plan,
        startsAt,
        endsAt: new Date(startsAt.getTime() + PERIOD_DAYS * DAY_MS),
        // Priced at its own start: a payment during the founder trial buys the first post-trial month.
        pricePaid: monthlyPrice(periods, plan, host.isFounder, host.createdAt, startsAt),
        isFounder: host.isFounder,
      },
    });
    await tx.host.update({ where: { id: hostId }, data: { plan } });
  }, TX_OPTIONS);
}
