import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { seedDemo } from "./demoSeed";

const NOW = new Date("2026-12-05T12:00:00+01:00");
const DEMO_EMAIL = "demo@insidr.app";
const DEMO_PASSWORD = "demo1234";
const DAY_MS = 24 * 60 * 60 * 1000;

async function demoHost() {
  return prisma.host.findUniqueOrThrow({ where: { email: DEMO_EMAIL } });
}

async function demoPeriodsCovering(at: Date) {
  const host = await demoHost();
  return prisma.subscriptionPeriod.findMany({
    where: { hostId: host.id, startsAt: { lte: at }, endsAt: { gt: at } },
  });
}

describe("seedDemo", () => {
  it("creates the city and the countryside region", async () => {
    await seedDemo(prisma, NOW);
    const locations = await prisma.location.findMany({ orderBy: { slug: "asc" } });
    expect(locations.map((l) => [l.slug, l.kind])).toEqual([
      ["fruska-gora-villages", "REGION"],
      ["novi-sad", "CITY"],
    ]);
  });

  it("creates two hosts, one of them the demo login", async () => {
    await seedDemo(prisma, NOW);
    expect(await prisma.host.count()).toBe(2);
    expect(await demoHost()).toBeTruthy();
  });

  it("stores the demo password as a bcrypt hash", async () => {
    await seedDemo(prisma, NOW);
    const host = await demoHost();
    expect(host.passwordHash).not.toBe(DEMO_PASSWORD);
    expect(await bcrypt.compare(DEMO_PASSWORD, host.passwordHash)).toBe(true);
  });

  it("gives the demo host a subscription period covering now", async () => {
    await seedDemo(prisma, NOW);
    expect(await demoPeriodsCovering(NOW)).toHaveLength(1);
  });

  it("is idempotent when run twice", async () => {
    await seedDemo(prisma, NOW);
    await seedDemo(prisma, NOW);
    expect(await prisma.location.count()).toBe(2);
    expect(await prisma.host.count()).toBe(2);
    expect(await demoPeriodsCovering(NOW)).toHaveLength(1);
    expect(await bcrypt.compare(DEMO_PASSWORD, (await demoHost()).passwordHash)).toBe(true);
  });

  it("keeps the demo subscription valid when setup is re-run later", async () => {
    const later = new Date(NOW.getTime() + 40 * DAY_MS);
    await seedDemo(prisma, NOW);
    await seedDemo(prisma, later);
    expect(await demoPeriodsCovering(later)).toHaveLength(1);
  });
});
