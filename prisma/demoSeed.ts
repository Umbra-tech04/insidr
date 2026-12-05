// Demo data for npm run setup (T04 skeleton, T15 fills in the final content).
// Idempotent: setup may run any number of times, so everything is upserted by a unique key
// and nothing is ever deleted or reset.
import bcrypt from "bcryptjs";
import type { PrismaClient } from "../src/generated/prisma/client";

const BCRYPT_COST = 10;
const PERIOD_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const STANDARD_PRICE_EUR = 5;

const LOCATIONS = [
  { slug: "novi-sad", name: "Novi Sad", kind: "CITY" },
  { slug: "fruska-gora-villages", name: "Fruška Gora villages", kind: "REGION" },
] as const;

// Temporary hosts until the P1 content arrives (T15). The first one is the demo login.
const HOSTS = [
  {
    email: "demo@insidr.app",
    password: "demo1234",
    name: "Demo Host",
    phone: "+381 60 000 0001",
    bio: "Temporary demo host.",
    languages: "en,sr",
    locationSlug: "novi-sad",
  },
  {
    email: "host2@insidr.app",
    password: "demo1234",
    name: "Second Host",
    phone: "+381 60 000 0002",
    bio: "Temporary second host.",
    languages: "en,sr,hu",
    locationSlug: "fruska-gora-villages",
  },
] as const;

export async function seedDemo(prisma: PrismaClient, now: Date = new Date()): Promise<void> {
  const locationIds = new Map<string, string>();
  for (const { slug, name, kind } of LOCATIONS) {
    const location = await prisma.location.upsert({
      where: { slug },
      create: { slug, name, kind },
      update: { name, kind },
    });
    locationIds.set(slug, location.id);
  }

  for (const { email, password, locationSlug, ...profile } of HOSTS) {
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    const host = await prisma.host.upsert({
      where: { email },
      create: { email, passwordHash, ...profile },
      update: { passwordHash, ...profile },
    });

    const locationId = locationIds.get(locationSlug)!;
    await prisma.hostLocation.upsert({
      where: { hostId_locationId: { hostId: host.id, locationId } },
      create: { hostId: host.id, locationId },
      update: {},
    });

    // A host is listed only with an active subscription: add a period only if none covers now.
    const covering = await prisma.subscriptionPeriod.findFirst({
      where: { hostId: host.id, startsAt: { lte: now }, endsAt: { gt: now } },
    });
    if (!covering) {
      await prisma.subscriptionPeriod.create({
        data: {
          hostId: host.id,
          plan: "STANDARD",
          startsAt: now,
          endsAt: new Date(now.getTime() + PERIOD_DAYS * DAY_MS),
          pricePaid: STANDARD_PRICE_EUR,
          isFounder: false,
        },
      });
    }
  }
}
