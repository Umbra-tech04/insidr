import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { effectiveStatus, type BookingStatus } from "@/lib/domain/bookingStatus";
import { PLAN_LIMITS, type Plan } from "@/lib/domain/plans";
import { isActive, type Period } from "@/lib/domain/pricing";
import { MAX_ANSWER_LENGTH, MAX_TAGLINE_LENGTH, PROFILE_QUESTIONS, validateProfile } from "@/lib/domain/profile";
import { findConflict } from "@/lib/domain/slots";
import { isTag } from "@/lib/domain/tags";
import { DOC_TYPES } from "@/app/admin/docTypes";
import { AI_MIN_CONFIDENCE, decideVerification, listPendingVerifications, readVerificationFile } from "@/lib/services/verification";
import { HOST_PHOTO_CREDITS } from "@/lib/ui/hostPhotoCredits";
import { ensureDemoDocuments, seedDemo } from "./demoSeed";
import { DEMO_DOCUMENTS } from "./seedContent";

// A private upload folder for this file: a test decision deletes the decided file, never one in the real uploads/.
process.env.UPLOAD_DIR = path.resolve("tmp", `seed-uploads-${randomUUID()}`);
afterAll(() => rmSync(process.env.UPLOAD_DIR!, { recursive: true, force: true }));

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
    hostPhotos: await prisma.hostPhoto.count(),
    verifications: await prisma.verification.count(),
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

  it("shows the verified-local badge with a document type, but not on every host", async () => {
    await seedDemo(prisma, NOW);
    const verified = await prisma.hostLocation.findMany({ where: { verifiedSince: { not: null } } });
    const hostIds = new Set(verified.map((v) => v.hostId));
    expect(hostIds.size).toBeGreaterThanOrEqual(4);
    expect(hostIds.size).toBeLessThan(await prisma.host.count());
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

  it("starts the demo food walk at 08:30 Belgrade time, when the market is busy", async () => {
    await seedDemo(prisma, NOW);
    const host = await demoHost();
    const walk = await prisma.program.findFirstOrThrow({
      where: { hostId: host.id, title: "Old Town food walk" },
      include: { slots: true },
    });
    expect(walk.slots.length).toBeGreaterThan(0);
    for (const s of walk.slots) expect(belgradeHour(s.startsAt)).toBe("08:30");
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

describe("seedDemo: host profiles and photos", () => {
  const PUBLIC_DIR = path.resolve("public");
  const PHOTOS_PER_HOST = 3;
  const MAX_PHOTO_BYTES = 260 * 1024;
  // Free licences only: no NC (non-commercial) or ND (no derivatives), since the photos are cropped.
  const ALLOWED_LICENCE = /^(CC0( 1\.0)?|Public domain|CC BY [0-9.]+|CC BY-SA [0-9.]+)$/;

  async function seededHosts() {
    await seedDemo(prisma, NOW);
    const hosts = await prisma.host.findMany({ include: { photos: { orderBy: { order: "asc" } } }, orderBy: { email: "asc" } });
    expect(hosts).toHaveLength(9);
    return hosts;
  }

  async function seededPhotoUrls() {
    const urls = (await seededHosts()).flatMap((h) => h.photos.map((p) => p.url));
    expect(urls).toHaveLength(9 * PHOTOS_PER_HOST);
    return urls;
  }

  /** Width of a baseline or progressive JPEG, read from its SOF segment. */
  function jpegWidth(bytes: Buffer): number {
    let i = 2;
    while (i < bytes.length) {
      const marker = bytes[i + 1];
      const length = bytes.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return bytes.readUInt16BE(i + 7);
      i += 2 + length;
    }
    throw new Error("no SOF segment");
  }

  /** Rows of public/hosts/CREDITS.md keyed by the file column (relative to public/hosts). */
  function creditsMarkdownRows(): Map<string, string[]> {
    const markdown = readFileSync(path.join(PUBLIC_DIR, "hosts", "CREDITS.md"), "utf8");
    const rows = new Map<string, string[]>();
    for (const line of markdown.split(/\r?\n/)) {
      if (!line.startsWith("|") || line.startsWith("|---") || line.startsWith("| File ")) continue;
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      rows.set(cells[0], cells);
    }
    return rows;
  }

  it("gives every host a tagline of at most 120 characters", async () => {
    for (const h of await seededHosts()) {
      expect(h.tagline.trim(), h.email).not.toBe("");
      expect(h.tagline.length, h.email).toBeLessThanOrEqual(MAX_TAGLINE_LENGTH);
    }
  });

  it("gives every host exactly three non-empty answers within the length limit", async () => {
    for (const h of await seededHosts()) {
      const answers: unknown = JSON.parse(h.answers);
      expect(Array.isArray(answers), h.email).toBe(true);
      expect(answers, h.email).toHaveLength(PROFILE_QUESTIONS.length);
      for (const a of answers as unknown[]) {
        expect(typeof a, h.email).toBe("string");
        expect((a as string).trim(), h.email).not.toBe("");
        expect((a as string).length, h.email).toBeLessThanOrEqual(MAX_ANSWER_LENGTH);
      }
    }
  });

  it("gives every host three ordered photos, the first one as photoUrl", async () => {
    for (const h of await seededHosts()) {
      expect(h.photos.map((p) => p.order), h.email).toEqual([0, 1, 2]);
      expect(h.photoUrl, h.email).toBe(h.photos[0].url);
    }
  });

  it("keeps every seeded profile valid for the profile form", async () => {
    for (const h of await seededHosts()) {
      const profile = { tagline: h.tagline, answers: JSON.parse(h.answers), photoUrls: h.photos.map((p) => p.url) };
      expect(validateProfile(profile), h.email).toEqual(profile);
    }
  });

  it("ships every photo file under public/", async () => {
    for (const url of await seededPhotoUrls()) {
      expect(url).toMatch(/^\/hosts\/[a-z-]+\/[1-3]\.jpg$/);
      expect(existsSync(path.join(PUBLIC_DIR, url)), url).toBe(true);
    }
  });

  it("keeps every photo 1200 px wide and at most 260 KB", async () => {
    for (const url of await seededPhotoUrls()) {
      const file = path.join(PUBLIC_DIR, url);
      expect(statSync(file).size, url).toBeLessThanOrEqual(MAX_PHOTO_BYTES);
      expect(jpegWidth(readFileSync(file)), url).toBe(1200);
    }
  });

  it("credits every photo in public/hosts/CREDITS.md and on the credits page, with the same author and source", async () => {
    const rows = creditsMarkdownRows();
    for (const url of await seededPhotoUrls()) {
      const credit = HOST_PHOTO_CREDITS.find((c) => c.file === url);
      expect(credit, url).toBeDefined();
      expect(credit!.author.trim(), url).not.toBe("");
      expect(credit!.licence.trim(), url).not.toBe("");
      expect(credit!.url, url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      const row = rows.get(url.slice("/hosts/".length));
      expect(row, url).toBeDefined();
      const [, title, author, licence, source] = row!;
      expect({ title, author, licence, source }, url).toEqual({
        title: credit!.title, author: credit!.author, licence: credit!.licence, source: credit!.url,
      });
    }
  });

  it("uses only CC0, public domain, CC BY or CC BY-SA licences", async () => {
    const urls = await seededPhotoUrls();
    const credits = HOST_PHOTO_CREDITS.filter((c) => urls.includes(c.file));
    expect(credits).toHaveLength(urls.length);
    for (const c of credits) expect(c.licence, c.file).toMatch(ALLOWED_LICENCE);
  });

  it("does not duplicate photos when setup is re-run", async () => {
    await seedDemo(prisma, NOW);
    await seedDemo(prisma, new Date(NOW.getTime() + DAY_MS));
    expect(await prisma.hostPhoto.count()).toBe(9 * PHOTOS_PER_HOST);
    for (const h of await seededHosts()) expect(h.photos, h.email).toHaveLength(PHOTOS_PER_HOST);
  });
});

describe("seedDemo: content review fixes", () => {
  async function host(email: string) {
    return prisma.host.findUniqueOrThrow({
      where: { email },
      include: { programs: { include: { slots: { include: { bookings: true } } } }, locations: true, verifications: true },
    });
  }
  const answersOf = (h: { answers: string }) => JSON.parse(h.answers) as string[];
  const program = (h: Awaited<ReturnType<typeof host>>, title: string) => {
    const p = h.programs.find((x) => x.title === title);
    expect(p, title).toBeDefined();
    return p!;
  };
  const MILA = "demo@insidr.app";
  const STEVAN = "host2@insidr.app";
  const IVANA = "ivana.saric@example.com";
  const EVA = "eva.molnar@example.com";
  const ZORAN = "zoran.horvat@example.com";
  const ZORAN_TOUR = "Fish paprikash evening on Fisherman's Island";

  it("starts Ivana's path from Brankov čardak, at the foot of the hill", async () => {
    await seedDemo(prisma, NOW);
    const [, place, remember] = answersOf(await host(IVANA));
    expect(place).toContain("up from Brankov čardak");
    expect(place).not.toMatch(/up to Brankov čardak/);
    expect(remember).not.toMatch(/Brankov čardak.*(peak|top|ridge)/);
  });

  it("shows Fruška Gora in Ivana's place photos (photo 1 is her portrait)", async () => {
    const credits = HOST_PHOTO_CREDITS.filter((c) => c.file.startsWith("/hosts/ivana-saric/"));
    expect(credits).toHaveLength(3);
    for (const c of credits) expect(c.url, c.file).not.toMatch(/geograph/i);
    const places = credits.filter((c) => !c.file.endsWith("/1.jpg"));
    expect(places.map((c) => c.file).sort()).toEqual(["/hosts/ivana-saric/2.jpg", "/hosts/ivana-saric/3.jpg"]);
    for (const c of places) expect(c.title, c.file).toMatch(/Fru[sš]ka|Stra[zž]ilovo/i);
  });

  it("gives no opening hours for the market in Mila's texts", async () => {
    await seedDemo(prisma, NOW);
    const mila = await host(MILA);
    const texts = [...answersOf(mila), program(mila, "Old Town food walk").description];
    for (const t of texts) expect(t).not.toMatch(/\b(before|after|from|until|till|opens?)\s+(nine|eight|seven|six|ten|\d)/i);
  });

  it("moves old 18:00 food-walk slots to 08:30 on re-run, keeping the bookings and their tokens", async () => {
    await seedDemo(prisma, NOW);
    const walkId = program(await host(MILA), "Old Town food walk").id;
    // An older seed started the walk at 18:00 Belgrade time: shift every slot 9.5 hours later.
    const shift = 9.5 * 60 * 60 * 1000;
    for (const s of await prisma.slot.findMany({ where: { programId: walkId } })) {
      await prisma.$transaction((tx) =>
        tx.slot.update({ where: { id: s.id }, data: { startsAt: new Date(s.startsAt.getTime() + shift), endsAt: new Date(s.endsAt.getTime() + shift) } }),
      );
    }
    const tokensBefore = (await prisma.booking.findMany({ orderBy: { id: "asc" } })).map((b) => b.token);

    await seedDemo(prisma, NOW);
    const slots = await prisma.slot.findMany({ where: { programId: walkId }, include: { bookings: true } });
    for (const s of slots) expect(belgradeHour(s.startsAt)).toBe("08:30");
    expect(new Set(slots.map((s) => s.startsAt.getTime())).size).toBe(slots.length);
    expect(slots.flatMap((s) => s.bookings)).toHaveLength(2);
    expect((await prisma.booking.findMany({ orderBy: { id: "asc" } })).map((b) => b.token)).toEqual(tokensBefore);
  });

  it("re-runs when a counter offer points at an old 18:00 slot, and keeps that slot", async () => {
    await seedDemo(prisma, NOW);
    const walkId = program(await host(MILA), "Old Town food walk").id;
    const old = await prisma.$transaction(async (tx) => {
      const offered = await tx.slot.create({
        data: { programId: walkId, startsAt: new Date("2026-12-20T17:00:00Z"), endsAt: new Date("2026-12-20T19:30:00Z") },
      });
      const asked = await tx.booking.findFirstOrThrow({ where: { status: "REQUESTED", slot: { programId: walkId } } });
      await tx.booking.update({ where: { id: asked.id }, data: { status: "COUNTER_OFFERED", counterSlotId: offered.id } });
      return offered;
    });
    expect(belgradeHour(old.startsAt)).toBe("18:00");

    await seedDemo(prisma, NOW);
    expect(await prisma.slot.findUnique({ where: { id: old.id } })).not.toBeNull();
  });

  it("meets Zoran at the entrance to Ribarsko ostrvo, with no claim about buses", async () => {
    await seedDemo(prisma, NOW);
    const zoran = await host(ZORAN);
    const evening = program(zoran, ZORAN_TOUR);
    expect(evening.meetingPoint).toMatch(/entrance to Ribarsko ostrvo/);
    expect(evening.meetingPoint).not.toMatch(/bus|tram|line|stop/i);
  });

  it("calls Zoran's dish fish paprikash in his profile and his tour", async () => {
    await seedDemo(prisma, NOW);
    const zoran = await host(ZORAN);
    const evening = program(zoran, ZORAN_TOUR);
    for (const t of [zoran.bio, zoran.tagline, ...answersOf(zoran), evening.description]) {
      expect(t).not.toMatch(/čorba|halász|fish soup/i);
    }
    expect(evening.description).toMatch(/fish paprikash/i);
    expect(zoran.tagline).toMatch(/fish paprikash/i);
  });

  it("renames Zoran's existing fish soup tour instead of adding a second one", async () => {
    await seedDemo(prisma, NOW);
    const before = program(await host(ZORAN), ZORAN_TOUR);
    // A database seeded before the rename still has the old title.
    await prisma.program.update({ where: { id: before.id }, data: { title: "Fish soup evening on Fisherman's Island" } });
    const programs = await prisma.program.count();

    await seedDemo(prisma, NOW);

    const zoran = await host(ZORAN);
    expect(zoran.programs.map((p) => p.title)).toEqual([ZORAN_TOUR]);
    expect(program(zoran, ZORAN_TOUR).id).toBe(before.id);
    expect(await prisma.program.count()).toBe(programs);
  });

  it("keeps Zoran as the one host with an expired subscription", async () => {
    await seedDemo(prisma, NOW);
    const hosts = await prisma.host.findMany({ include: { subscriptions: true } });
    expect(hosts.filter((h) => !active(h.subscriptions)).map((h) => h.email)).toEqual([ZORAN]);
  });

  it("has Luka verified as a local since 2023", async () => {
    await seedDemo(prisma, NOW);
    const luka = await host("luka.djordjevic@example.com");
    expect(luka.locations.map((l) => l.verifiedSince)).toEqual([2023]);
  });

  it("has Ana cook paprikash and strudel in both her profile and her lunch", async () => {
    await seedDemo(prisma, NOW);
    const ana = await host("ana.lukic@example.com");
    expect(answersOf(ana)[2]).toMatch(/paprikash and strudel/);
    expect(answersOf(ana).join(" ")).not.toMatch(/beans/i);
    expect(program(ana, "Home-cooked Vojvodina lunch").description).toMatch(/paprikash and strudel/);
    const photo = HOST_PHOTO_CREDITS.find((c) => c.file === "/hosts/ana-lukic/3.jpg");
    expect(photo?.subject).toMatch(/paprikash|strudel/i);
  });

  it("makes Ana's morning run an easy 5 km in 60 minutes, all paces welcome", async () => {
    await seedDemo(prisma, NOW);
    const run = program(await host("ana.lukic@example.com"), "Morning run on the Danube quay");
    expect(run.description).toMatch(/\b5 km\b/);
    expect(run.description).not.toMatch(/\b7 km\b/);
    expect(run.description).toMatch(/all paces welcome/i);
    expect(run.durationMinutes).toBe(60);
  });

  it("has Stevan and Eva verified, with an approved verification behind the badge", async () => {
    await seedDemo(prisma, NOW);
    for (const email of [STEVAN, EVA]) {
      const h = await host(email);
      expect(h.locations.every((l) => l.verifiedSince !== null && l.verifiedDocType), email).toBe(true);
      expect(h.verifications.map((v) => v.status), email).toEqual(["APPROVED"]);
    }
  });

  it("keeps Ivana not verified, with her document waiting in the admin queue", async () => {
    await seedDemo(prisma, NOW);
    const ivana = await host(IVANA);
    expect(ivana.locations.map((l) => l.verifiedSince)).toEqual([null]);
    expect(ivana.verifications.map((v) => v.status)).toEqual(["PENDING"]);
    expect((await listPendingVerifications()).map((v) => v.hostName)).toContain("Ivana Šarić");
  });

  it("gives every badge-holder an approved verification and nobody else one", async () => {
    await seedDemo(prisma, NOW);
    const hosts = await prisma.host.findMany({ include: { locations: true, verifications: true } });
    for (const h of hosts) {
      const badge = h.locations.some((l) => l.verifiedSince !== null);
      expect(h.verifications.some((v) => v.status === "APPROVED"), h.email).toBe(badge);
    }
  });

  it("updates the verified state of hosts that already exist", async () => {
    await seedDemo(prisma, NOW);
    const stevan = await host(STEVAN);
    // An older seed left Stevan without a badge or a verification.
    await prisma.$transaction(async (tx) => {
      await tx.hostLocation.updateMany({ where: { hostId: stevan.id }, data: { verifiedSince: null, verifiedDocType: null } });
      await tx.verification.deleteMany({ where: { hostId: stevan.id } });
    });
    await seedDemo(prisma, NOW);
    const after = await host(STEVAN);
    expect(after.locations.every((l) => l.verifiedSince !== null)).toBe(true);
    expect(after.verifications.map((v) => v.status)).toEqual(["APPROVED"]);
  });

  it("puts Ivana back in the queue on re-run, even after an admin decided her document", async () => {
    await seedDemo(prisma, NOW);
    const [pending] = (await listPendingVerifications()).filter((v) => v.hostName === "Ivana Šarić");
    await decideVerification(pending.id, { approve: true, docType: "UTILITY_BILL", sinceYear: 2015 }, "ADMIN");
    await seedDemo(prisma, NOW);
    const ivana = await host(IVANA);
    expect(ivana.locations.map((l) => l.verifiedSince)).toEqual([null]);
    expect(ivana.verifications.map((v) => v.status)).toEqual(["PENDING"]);
  });
});

describe("seedDemo: admin demo data", () => {
  const verificationsOf = async (email: string) =>
    (await prisma.host.findUniqueOrThrow({ where: { email }, include: { verifications: true } })).verifications;

  it("mixes AI and admin decisions with their confidences, the AI only at or above the bar", async () => {
    await seedDemo(prisma, NOW);
    const want: Record<string, [string, number | null]> = {
      "demo@insidr.app": ["AI", 0.93],
      "luka.djordjevic@example.com": ["AI", 0.88],
      "milan.popovic@example.com": ["AI", 0.91],
      "host2@insidr.app": ["AI", 0.86],
      "nikola.varga@example.com": ["ADMIN", 0.64],
      "ana.lukic@example.com": ["ADMIN", 0.72],
      "eva.molnar@example.com": ["ADMIN", null],
    };
    for (const [email, [by, confidence]] of Object.entries(want)) {
      const [v] = (await verificationsOf(email)).filter((x) => x.status === "APPROVED");
      expect([v.decidedBy, v.aiConfidence], email).toEqual([by, confidence]);
    }
    const approved = await prisma.verification.findMany({ where: { status: "APPROVED" } });
    for (const v of approved.filter((x) => x.decidedBy === "AI")) expect(v.aiConfidence).toBeGreaterThanOrEqual(AI_MIN_CONFIDENCE);
    // Spread over the past month, so "Recent decisions" is not one date.
    expect(new Set(approved.map((v) => v.createdAt.toISOString().slice(0, 10))).size).toBe(approved.length);
    expect(approved.every((v) => v.createdAt < NOW)).toBe(true);
  });

  it("queues Ivana and Zoran with an AI suggestion below the bar and a fake sample file", async () => {
    await seedDemo(prisma, NOW);
    const pending = await listPendingVerifications();
    const byHost = new Map(pending.map((v) => [v.hostName, v]));
    expect(byHost.get("Ivana Šarić")).toMatchObject({ docType: "UTILITY_BILL", sinceYear: 2019, aiConfidence: 0.58, filePath: "demo-utility-bill.png" });
    expect(byHost.get("Zoran Horvat")).toMatchObject({ docType: "RENTAL_CONTRACT", sinceYear: 2015, aiConfidence: 0.74, filePath: "demo-rental-contract.png" });
    for (const v of pending) {
      expect(Object.keys(DOC_TYPES)).toContain(v.docType);
      expect(v.aiConfidence!).toBeLessThan(AI_MIN_CONFIDENCE);
      expect(DEMO_DOCUMENTS).toContain(v.filePath);
    }
  });

  it("copies the sample documents to the upload folder, where the admin can open them", async () => {
    await seedDemo(prisma, NOW);
    await ensureDemoDocuments(process.env.UPLOAD_DIR!);
    await ensureDemoDocuments(process.env.UPLOAD_DIR!); // a second run keeps the files
    for (const v of await listPendingVerifications()) {
      const file = await readVerificationFile(v.id);
      expect(file?.contentType, v.hostName).toBe("image/png");
    }
  });

  it("has one guest no-show on Luka's tour and one host no-show on Zoran's, reported after the start, without reviews", async () => {
    await seedDemo(prisma, NOW);
    const missed = await prisma.booking.findMany({
      where: { OR: [{ guestNoShowAt: { not: null } }, { hostNoShowAt: { not: null } }] },
      include: { slot: { include: { program: { include: { host: true } } } }, reviews: true },
    });
    expect(missed.map((b) => [b.slot.program.host.email, b.guestNoShowAt ? "GUEST" : "HOST"]).sort()).toEqual([
      ["luka.djordjevic@example.com", "GUEST"],
      ["zoran.horvat@example.com", "HOST"],
    ]);
    for (const b of missed) {
      expect(b.status).toBe("CONFIRMED");
      expect(b.slot.endsAt < NOW).toBe(true);
      expect(b.reviews).toEqual([]);
      expect((b.guestNoShowAt ?? b.hostNoShowAt)!.getTime() - b.slot.startsAt.getTime()).toBe(3 * 60 * 60 * 1000);
    }
  });

  it("lets the guest who missed a tour ask Stevan again, so his request card shows the missed tour", async () => {
    await seedDemo(prisma, NOW);
    const later = await prisma.booking.findMany({
      where: { touristEmail: "jonas.brandt@example.com" },
      include: { slot: { include: { program: { include: { host: true } } } } },
    });
    const request = later.find((b) => b.status === "REQUESTED");
    expect(later).toHaveLength(2);
    expect(request?.slot.program.host.email).toBe("host2@insidr.app");
    expect(request!.slot.startsAt > NOW).toBe(true);
  });

  it("changes nothing when run a second time", async () => {
    await seedDemo(prisma, NOW);
    const snapshot = async () => ({
      verifications: await prisma.verification.findMany({ orderBy: { id: "asc" } }),
      bookings: await prisma.booking.findMany({ orderBy: { id: "asc" }, omit: { updatedAt: true } }),
      counts: await counts(),
    });
    const first = await snapshot();
    await seedDemo(prisma, NOW);
    expect(await snapshot()).toEqual(first);
  });
});
