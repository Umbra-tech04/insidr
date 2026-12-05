import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { effectiveStatus, type BookingStatus } from "@/lib/domain/bookingStatus";
import { PLAN_LIMITS, type Plan } from "@/lib/domain/plans";
import { isActive, type Period } from "@/lib/domain/pricing";
import { findConflict } from "@/lib/domain/slots";
import { isTag } from "@/lib/domain/tags";
import { seedDemo } from "./demoSeed";

const NOW = new Date("2026-12-05T12:00:00+01:00");
const DEMO_EMAIL = "demo@insidr.app";
const DEMO_PASSWORD = "demo1234";
const DAY_MS = 24 * 60 * 60 * 1000;

// Vojvodina, generously: every seeded stop must fall inside this box.
const VOJVODINA = { minLat: 44.6, maxLat: 46.2, minLng: 18.8, maxLng: 21.6 };

async function demoHost() {
  return prisma.host.findUniqueOrThrow({ where: { email: DEMO_EMAIL } });
}

async function demoPeriodsCovering(at: Date) {
  const host = await demoHost();
  return prisma.subscriptionPeriod.findMany({
    where: { hostId: host.id, startsAt: { lte: at }, endsAt: { gt: at } },
  });
}

async function hostsWithPeriods() {
  return prisma.host.findMany({ include: { subscriptions: true, locations: true, programs: true } });
}

const active = (periods: { startsAt: Date; endsAt: Date }[], at = NOW) => isActive(periods as Period[], at);

const belgradeHour = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Belgrade", hour: "2-digit", minute: "2-digit" }).format(d);

async function counts() {
  return {
    locations: await prisma.location.count(),
    hosts: await prisma.host.count(),
    hostLocations: await prisma.hostLocation.count(),
    periods: await prisma.subscriptionPeriod.count(),
    programs: await prisma.program.count(),
    stops: await prisma.stop.count(),
    slots: await prisma.slot.count(),
    bookings: await prisma.booking.count(),
    reviews: await prisma.review.count(),
    devMails: await prisma.devMail.count(),
  };
}

describe("seedDemo: locations and hosts", () => {
  it("creates the city and the countryside region", async () => {
    await seedDemo(prisma, NOW);
    const locations = await prisma.location.findMany({ orderBy: { slug: "asc" } });
    expect(locations.map((l) => [l.slug, l.kind])).toEqual([
      ["fruska-gora-villages", "REGION"],
      ["novi-sad", "CITY"],
    ]);
  });

  it("creates nine hosts, including both demo logins", async () => {
    await seedDemo(prisma, NOW);
    expect(await prisma.host.count()).toBe(9);
    expect(await demoHost()).toBeTruthy();
    expect(await prisma.host.findUnique({ where: { email: "host2@insidr.app" } })).toBeTruthy();
  });

  it("stores the demo password as a bcrypt hash", async () => {
    await seedDemo(prisma, NOW);
    const host = await demoHost();
    expect(host.passwordHash).not.toBe(DEMO_PASSWORD);
    expect(await bcrypt.compare(DEMO_PASSWORD, host.passwordHash)).toBe(true);
  });

  it("has two PRO hosts, three founders and one licensed guide", async () => {
    await seedDemo(prisma, NOW);
    const hosts = await hostsWithPeriods();
    const pro = hosts.filter((h) => h.plan === "PRO");
    expect(pro).toHaveLength(2);
    for (const h of pro) {
      expect(h.subscriptions.filter((p) => active([p])).map((p) => p.plan)).toEqual(["PRO"]);
    }
    const founders = hosts.filter((h) => h.isFounder);
    expect(founders).toHaveLength(3);
    for (const h of founders) expect(h.subscriptions.every((p) => p.isFounder)).toBe(true);
    expect(hosts.filter((h) => h.licensedGuide)).toHaveLength(1);
  });

  it("has exactly one host with an expired subscription; every other host is active", async () => {
    await seedDemo(prisma, NOW);
    const hosts = await hostsWithPeriods();
    const expired = hosts.filter((h) => !active(h.subscriptions));
    expect(expired).toHaveLength(1);
    expect(expired[0].subscriptions.length).toBeGreaterThan(0);
  });

  it("gives the demo host a subscription period covering now", async () => {
    await seedDemo(prisma, NOW);
    expect(await demoPeriodsCovering(NOW)).toHaveLength(1);
  });

  it("shows the verified-local badge on four or five hosts only", async () => {
    await seedDemo(prisma, NOW);
    const verified = await prisma.hostLocation.findMany({ where: { verifiedSince: { not: null } } });
    const hostIds = new Set(verified.map((v) => v.hostId));
    expect(hostIds.size).toBeGreaterThanOrEqual(4);
    expect(hostIds.size).toBeLessThanOrEqual(5);
    for (const v of verified) expect(v.verifiedDocType).toBeTruthy();
  });
});

describe("seedDemo: programs", () => {
  it("creates 12 to 15 programs with valid tags and starting view counts", async () => {
    await seedDemo(prisma, NOW);
    const programs = await prisma.program.findMany();
    expect(programs.length).toBeGreaterThanOrEqual(12);
    expect(programs.length).toBeLessThanOrEqual(15);
    for (const p of programs) {
      const tags = p.tags.split(",");
      expect(tags.length).toBeGreaterThan(0);
      for (const t of tags) expect(isTag(t), `${p.title}: ${t}`).toBe(true);
      expect(p.views).toBeGreaterThanOrEqual(5);
      expect(p.views).toBeLessThanOrEqual(120);
      expect(p.priceEur).toBeGreaterThan(0);
    }
  });

  it("keeps every host within its plan limits and its own locations", async () => {
    await seedDemo(prisma, NOW);
    const hosts = await hostsWithPeriods();
    expect(hosts.flatMap((h) => h.programs).length).toBeGreaterThanOrEqual(12);
    for (const h of hosts) {
      const limits = PLAN_LIMITS[h.plan as Plan];
      expect(h.programs.length, h.email).toBeLessThanOrEqual(limits.programs);
      expect(h.locations.length, h.email).toBeLessThanOrEqual(limits.locations);
      const own = new Set(h.locations.map((l) => l.locationId));
      for (const p of h.programs) expect(own.has(p.locationId), p.title).toBe(true);
    }
  });

  it("gives every program at least two ordered stops inside Vojvodina", async () => {
    await seedDemo(prisma, NOW);
    const programs = await prisma.program.findMany({ include: { stops: { orderBy: { order: "asc" } } } });
    expect(programs.length).toBeGreaterThanOrEqual(12);
    for (const p of programs) {
      expect(p.stops.length, p.title).toBeGreaterThanOrEqual(2);
      expect(p.stops.map((s) => s.order)).toEqual(p.stops.map((_, i) => i + 1));
      for (const s of p.stops) {
        expect(s.lat, `${p.title}: ${s.name}`).toBeGreaterThan(VOJVODINA.minLat);
        expect(s.lat, `${p.title}: ${s.name}`).toBeLessThan(VOJVODINA.maxLat);
        expect(s.lng, `${p.title}: ${s.name}`).toBeGreaterThan(VOJVODINA.minLng);
        expect(s.lng, `${p.title}: ${s.name}`).toBeLessThan(VOJVODINA.maxLng);
      }
    }
  });
});

describe("seedDemo: slots", () => {
  it("gives every program 3 to 5 slots in the next 14 days, each as long as the program", async () => {
    await seedDemo(prisma, NOW);
    const programs = await prisma.program.findMany({ include: { slots: true } });
    expect(programs.length).toBeGreaterThanOrEqual(12);
    for (const p of programs) {
      const future = p.slots.filter((s) => s.startsAt > NOW);
      expect(future.length, p.title).toBeGreaterThanOrEqual(3);
      expect(future.length, p.title).toBeLessThanOrEqual(5);
      for (const s of future) {
        expect(s.startsAt.getTime()).toBeLessThan(NOW.getTime() + 15 * DAY_MS);
        expect(s.endsAt.getTime() - s.startsAt.getTime()).toBe(p.durationMinutes * 60_000);
      }
    }
  });

  it("starts the demo food walk at 18:00 Belgrade time", async () => {
    await seedDemo(prisma, NOW);
    const host = await demoHost();
    const walk = await prisma.program.findFirstOrThrow({
      where: { hostId: host.id, title: "Old Town food walk" },
      include: { slots: true },
    });
    expect(walk.slots.length).toBeGreaterThan(0);
    for (const s of walk.slots) expect(belgradeHour(s.startsAt)).toBe("18:00");
  });

  it("keeps the buffer between the slots of each host", async () => {
    await seedDemo(prisma, NOW);
    const hosts = await prisma.host.findMany({ include: { programs: { include: { slots: true } } } });
    expect(hosts.flatMap((h) => h.programs.flatMap((p) => p.slots)).length).toBeGreaterThan(40);
    for (const h of hosts) {
      const slots = h.programs.flatMap((p) => p.slots);
      slots.forEach((s, i) => {
        const others = slots.filter((_, j) => j !== i);
        expect(findConflict(s, others, h.bufferMinutes), h.email).toBeNull();
      });
    }
  });
});

describe("seedDemo: bookings, reviews and demo links", () => {
  async function bookingsWithSlot() {
    return prisma.booking.findMany({ include: { slot: { include: { program: true } }, reviews: true } });
  }

  it("has one past CONFIRMED booking of the demo host, now COMPLETED and not yet reviewed", async () => {
    const links = await seedDemo(prisma, NOW);
    const host = await demoHost();
    const past = (await bookingsWithSlot()).filter(
      (b) => b.slot.program.hostId === host.id && b.slot.endsAt <= NOW,
    );
    expect(past).toHaveLength(1);
    expect(past[0].status).toBe("CONFIRMED");
    expect(effectiveStatus(past[0].status as BookingStatus, past[0].slot, NOW)).toBe("COMPLETED");
    expect(past[0].reviews).toEqual([]);
    expect(links.pastBooking).toBe(`/b/${past[0].token}`);
  });

  it("has one pending request on a future slot of the demo host", async () => {
    const links = await seedDemo(prisma, NOW);
    const host = await demoHost();
    const pending = (await bookingsWithSlot()).filter(
      (b) => b.slot.program.hostId === host.id && b.status === "REQUESTED",
    );
    expect(pending).toHaveLength(1);
    expect(pending[0].slot.startsAt > NOW).toBe(true);
    expect(pending[0].emailVerified).toBe(true);
    expect(links.pendingRequest).toBe(`/b/${pending[0].token}`);
  });

  it("has a few reviews, only on completed bookings, with ratings from 1 to 5", async () => {
    await seedDemo(prisma, NOW);
    const reviewed = (await bookingsWithSlot()).filter((b) => b.reviews.length > 0);
    expect(reviewed.length).toBeGreaterThanOrEqual(4);
    for (const b of reviewed) {
      expect(effectiveStatus(b.status as BookingStatus, b.slot, NOW)).toBe("COMPLETED");
      for (const r of b.reviews) {
        expect(Number.isInteger(r.rating)).toBe(true);
        expect(r.rating).toBeGreaterThanOrEqual(1);
        expect(r.rating).toBeLessThanOrEqual(5);
      }
    }
  });

  it("writes a dev mail with the link of each demo booking", async () => {
    const links = await seedDemo(prisma, NOW);
    const mailLinks = (await prisma.devMail.findMany()).map((m) => m.link);
    expect(mailLinks).toContain(links.pastBooking);
    expect(mailLinks).toContain(links.pendingRequest);
  });
});

describe("seedDemo: re-runs", () => {
  it("is idempotent when run twice", async () => {
    await seedDemo(prisma, NOW);
    const first = await counts();
    await seedDemo(prisma, NOW);
    expect(await counts()).toEqual(first);
    expect(await demoPeriodsCovering(NOW)).toHaveLength(1);
    expect(await bcrypt.compare(DEMO_PASSWORD, (await demoHost()).passwordHash)).toBe(true);
  });

  it("keeps the demo booking tokens when setup is re-run", async () => {
    const first = await seedDemo(prisma, NOW);
    const tokensBefore = (await prisma.booking.findMany({ orderBy: { id: "asc" } })).map((b) => b.token);
    expect(tokensBefore.length).toBeGreaterThanOrEqual(7);
    expect(first.pastBooking).toMatch(/^\/b\/.+/);
    const second = await seedDemo(prisma, new Date(NOW.getTime() + DAY_MS));
    expect(second).toEqual(first);
    const tokensAfter = (await prisma.booking.findMany({ orderBy: { id: "asc" } })).map((b) => b.token);
    expect(tokensAfter).toEqual(tokensBefore);
  });

  it("keeps the demo subscription valid when setup is re-run later", async () => {
    const later = new Date(NOW.getTime() + 40 * DAY_MS);
    await seedDemo(prisma, NOW);
    await seedDemo(prisma, later);
    expect(await demoPeriodsCovering(later)).toHaveLength(1);
  });
});
