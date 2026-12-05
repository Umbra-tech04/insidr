import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createHost, NOW } from "@/test/fixtures";
import { TX_OPTIONS } from "./bookingCore";
import { simulatePayment } from "./subscription";

const DAY_MS = 86_400_000;

async function seedFounder(daysSinceSignup: number) {
  const host = await createHost();
  const createdAt = new Date(NOW.getTime() - daysSinceSignup * DAY_MS);
  await prisma.$transaction(async (tx) => {
    await tx.host.update({ where: { id: host.id }, data: { isFounder: true, createdAt } });
    await tx.subscriptionPeriod.updateMany({
      where: { hostId: host.id },
      data: {
        isFounder: true,
        pricePaid: 0,
        startsAt: createdAt,
        endsAt: new Date(createdAt.getTime() + 90 * DAY_MS),
      },
    });
  }, TX_OPTIONS);
  return host;
}

function latestPeriod(hostId: string) {
  return prisma.subscriptionPeriod.findFirstOrThrow({
    where: { hostId },
    orderBy: { startsAt: "desc" },
  });
}

describe("simulatePayment", () => {
  it("renews at the active period's end for 30 days and persists the Pro plan", async () => {
    const host = await createHost();
    const active = await latestPeriod(host.id);

    await simulatePayment(host.id, "PRO", NOW);

    expect(await latestPeriod(host.id)).toMatchObject({
      startsAt: active.endsAt,
      endsAt: new Date(active.endsAt.getTime() + 30 * DAY_MS),
      plan: "PRO",
      pricePaid: 9,
      isFounder: false,
    });
    expect(await prisma.host.findUniqueOrThrow({ where: { id: host.id } }))
      .toMatchObject({ plan: "PRO" });
  });

  it("starts at now when the previous period has expired", async () => {
    const host = await createHost({ active: false });

    await simulatePayment(host.id, "STANDARD", NOW);

    expect(await latestPeriod(host.id)).toMatchObject({
      startsAt: NOW,
      endsAt: new Date(NOW.getTime() + 30 * DAY_MS),
    });
  });

  it("queues a second payment after the already-paid period, without overlap", async () => {
    const host = await createHost();
    const active = await latestPeriod(host.id);

    await simulatePayment(host.id, "PRO", NOW);
    await simulatePayment(host.id, "PRO", NOW);

    const paid = await prisma.subscriptionPeriod.findMany({
      where: { hostId: host.id, plan: "PRO" },
      orderBy: { startsAt: "asc" },
    });
    const day = (n: number) => new Date(active.endsAt.getTime() + n * DAY_MS);
    expect(paid.map((p) => [p.startsAt, p.endsAt])).toEqual([
      [day(0), day(30)],
      [day(30), day(60)],
    ]);
  });

  it("charges zero during a founder's trial", async () => {
    const host = await seedFounder(60);

    await simulatePayment(host.id, "STANDARD", NOW);

    expect(await latestPeriod(host.id)).toMatchObject({ pricePaid: 0, isFounder: true });
  });

  it("charges the retained founder Standard price after the trial within grace", async () => {
    const host = await seedFounder(100);

    await simulatePayment(host.id, "STANDARD", NOW);

    expect(await latestPeriod(host.id)).toMatchObject({ pricePaid: 3, isFounder: true });
  });

  it("reports NOT_FOUND for an unknown host", async () => {
    await expect(simulatePayment("missing", "STANDARD", NOW)).rejects.toMatchObject({
      name: "BookingError",
      code: "NOT_FOUND",
    });
  });
});
