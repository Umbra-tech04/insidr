// Demo data for npm run setup (T15). The content lives in seedContent.ts.
// Idempotent: setup may run any number of times. Rows are found by natural keys (host e-mail,
// host + program title, program + stop order, program + slot start, tourist e-mail) and nothing is
// ever reset. The only deletion: each seeded host's HostPhoto rows are replaced by the seeded gallery.
// Bookings are found by tourist e-mail + program, so one made-up guest can have two bookings.
// Seeded booking tokens are random once and kept on every re-run.
// All writes run in one prisma.$transaction (AGENTS.md "Database rule").
import { randomBytes } from "node:crypto";
import { constants, copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import type { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { BOOKINGS, DEMO_DOCUMENTS, DEMO_PASSWORD, HOSTS, LOCATIONS, type ProgramContent } from "./seedContent";

type Tx = Prisma.TransactionClient;

const BCRYPT_COST = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const TZ = "Europe/Belgrade";
const LIST_PRICE = { STANDARD: 5, PRO: 9 } as const;

export type DemoLinks = { pastBooking: string; pendingRequest: string };

const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const offsetFormat = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" });
const mailDate = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" });

/** Offset of Europe/Belgrade from UTC at instant `d`, in ms (+1h in winter, +2h in summer). */
function belgradeOffsetMs(d: Date): number {
  const name = offsetFormat.formatToParts(d).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name);
  if (!m) return 0;
  return (m[1] === "+" ? 1 : -1) * (Number(m[2]) * 60 + Number(m[3])) * 60_000;
}

/** Belgrade wall-clock `time` ("HH:MM") on the calendar day `dayOffset` days after `now`'s Belgrade date. */
function belgradeAt(now: Date, dayOffset: number, time: string): Date {
  const [y, mo, d] = ymd.format(now).split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d + dayOffset, h, mi);
  const first = new Date(guess - belgradeOffsetMs(new Date(guess)));
  return new Date(guess - belgradeOffsetMs(first));
}

function totalPrice(p: ProgramContent, guests: number): number {
  return p.priceMode === "PER_GROUP" ? p.priceEur : p.priceEur * guests;
}

async function ensureSlot(tx: Tx, programId: string, p: ProgramContent, startsAt: Date) {
  const existing = await tx.slot.findFirst({ where: { programId, startsAt } });
  if (existing) return existing;
  const endsAt = new Date(startsAt.getTime() + p.durationMinutes * 60_000);
  return tx.slot.create({ data: { programId, startsAt, endsAt } });
}

const belgradeTime = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

type SeedLocation = (typeof HOSTS)[number]["locations"][number];

/**
 * The seed decides the verification state of its hosts, like their profile: a verified host keeps exactly one
 * APPROVED row (the badge's source in the admin), a pending one exactly one PENDING row, anyone else none.
 * Existing rows in the wanted state are kept (stable ids), the rest are deleted; an uploaded file of a deleted row
 * is left to the orphan-upload sweep.
 */
async function syncVerification(tx: Tx, now: Date, hostId: string, locationId: string, loc: SeedLocation) {
  const wanted = loc.verifiedSince ? "APPROVED" : loc.pendingVerification ? "PENDING" : null;
  const rows = await tx.verification.findMany({ where: { hostId, locationId }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
  const keep = wanted ? rows.find((r) => r.status === wanted) : undefined;
  const stale = rows.filter((r) => r !== keep).map((r) => r.id);
  if (stale.length > 0) await tx.verification.deleteMany({ where: { id: { in: stale } } });

  if (wanted === "APPROVED") {
    const decision = {
      decidedBy: loc.decidedBy ?? "ADMIN",
      aiConfidence: loc.aiConfidence ?? null,
      docType: loc.verifiedDocType ?? null,
      sinceYear: loc.verifiedSince ?? null,
      filePath: null,
      createdAt: new Date(now.getTime() - (loc.decidedDaysAgo ?? 30) * DAY_MS),
    };
    if (keep) await tx.verification.update({ where: { id: keep.id }, data: decision });
    else await tx.verification.create({ data: { hostId, locationId, status: "APPROVED", ...decision } });
  } else if (wanted === "PENDING") {
    // The AI's reading (below the auto-approve bar) and a fake sample file, copied to the upload folder by ensureDemoDocuments.
    const s = loc.suggestion;
    const waiting = { docType: s?.docType ?? null, sinceYear: s?.sinceYear ?? null, aiConfidence: s?.aiConfidence ?? null, filePath: s?.file ?? null };
    if (keep) await tx.verification.update({ where: { id: keep.id }, data: waiting });
    else await tx.verification.create({ data: { hostId, locationId, status: "PENDING", createdAt: new Date(now.getTime() - DAY_MS), ...waiting } });
  }
}

/** Removes unbooked slots that still start at a time an earlier seed used for this program. A slot a host offered in a counter offer stays. */
async function removeFormerSlots(tx: Tx, programId: string, p: ProgramContent) {
  if (!p.formerTimes?.length) return;
  const unbooked = await tx.slot.findMany({ where: { programId, bookings: { none: {} }, counterBookings: { none: {} } } });
  const former = unbooked.filter((s) => p.formerTimes!.includes(belgradeTime.format(s.startsAt))).map((s) => s.id);
  if (former.length > 0) await tx.slot.deleteMany({ where: { id: { in: former } } });
}

async function seedHosts(tx: Tx, now: Date, passwordHash: string) {
  const locationIds = new Map<string, string>();
  for (const { slug, name, kind } of LOCATIONS) {
    const location = await tx.location.upsert({ where: { slug }, create: { slug, name, kind }, update: { name, kind } });
    locationIds.set(slug, location.id);
  }

  const programIds = new Map<string, string>(); // `${hostKey}/${title}` -> id
  for (const h of HOSTS) {
    const profile = {
      name: h.name,
      phone: h.phone,
      bio: h.bio,
      languages: h.languages,
      tagline: h.tagline,
      answers: JSON.stringify(h.answers),
      photoUrl: h.photos[0] ?? null,
      plan: h.plan,
      isFounder: h.isFounder,
      licensedGuide: h.licensedGuide,
    };
    const host = await tx.host.upsert({
      where: { email: h.email },
      create: {
        email: h.email,
        passwordHash,
        ...profile,
        createdAt: new Date(now.getTime() - (h.isFounder ? 40 : 200) * DAY_MS),
      },
      update: { passwordHash, ...profile },
    });

    // The gallery is replaced as a whole, so re-runs never duplicate photos.
    await tx.hostPhoto.deleteMany({ where: { hostId: host.id } });
    await tx.hostPhoto.createMany({ data: h.photos.map((url, order) => ({ hostId: host.id, url, order })) });

    for (const loc of h.locations) {
      const locationId = locationIds.get(loc.slug)!;
      const badge = { verifiedSince: loc.verifiedSince ?? null, verifiedDocType: loc.verifiedDocType ?? null };
      await tx.hostLocation.upsert({
        where: { hostId_locationId: { hostId: host.id, locationId } },
        create: { hostId: host.id, locationId, ...badge },
        update: badge,
      });
      await syncVerification(tx, now, host.id, locationId, loc);
    }

    if (h.subscription === "active") {
      // Listed only with an active subscription: add a period only if none covers now.
      const covering = await tx.subscriptionPeriod.findFirst({
        where: { hostId: host.id, startsAt: { lte: now }, endsAt: { gt: now } },
      });
      if (!covering) {
        await tx.subscriptionPeriod.create({
          data: {
            hostId: host.id,
            plan: h.plan,
            startsAt: new Date(now.getTime() - 10 * DAY_MS),
            endsAt: new Date(now.getTime() + 20 * DAY_MS),
            pricePaid: h.isFounder ? 0 : LIST_PRICE[h.plan], // founders are in their free trial
            isFounder: h.isFounder,
          },
        });
      }
    } else if ((await tx.subscriptionPeriod.count({ where: { hostId: host.id } })) === 0) {
      await tx.subscriptionPeriod.create({
        data: {
          hostId: host.id,
          plan: h.plan,
          startsAt: new Date(now.getTime() - 40 * DAY_MS),
          endsAt: new Date(now.getTime() - 10 * DAY_MS),
          pricePaid: LIST_PRICE[h.plan],
          isFounder: h.isFounder,
        },
      });
    }

    for (const p of h.programs) {
      const data = {
        locationId: locationIds.get(p.locationSlug)!,
        description: p.description,
        tags: p.tags.join(","),
        priceEur: p.priceEur,
        priceMode: p.priceMode,
        groupType: p.groupType,
        maxGuests: p.maxGuests,
        durationMinutes: p.durationMinutes,
        meetingPoint: p.meetingPoint,
        views: p.views,
      };
      const existing =
        (await tx.program.findFirst({ where: { hostId: host.id, title: p.title } })) ??
        (await tx.program.findFirst({ where: { hostId: host.id, title: { in: p.formerTitles ?? [] } } }));
      const program = existing
        ? await tx.program.update({ where: { id: existing.id }, data: { title: p.title, ...data } })
        : await tx.program.create({ data: { hostId: host.id, title: p.title, ...data } });
      programIds.set(`${h.key}/${p.title}`, program.id);

      for (const [i, s] of p.stops.entries()) {
        const order = i + 1;
        const stop = { name: s.name, lat: s.lat, lng: s.lng, note: s.note ?? "" };
        const found = await tx.stop.findFirst({ where: { programId: program.id, order } });
        if (found) await tx.stop.update({ where: { id: found.id }, data: stop });
        else await tx.stop.create({ data: { programId: program.id, order, ...stop } });
      }

      await removeFormerSlots(tx, program.id, p);
      for (const day of p.days) await ensureSlot(tx, program.id, p, belgradeAt(now, day, p.time));
    }
  }
  return { programIds };
}

async function seedBookings(tx: Tx, now: Date, programIds: Map<string, string>): Promise<DemoLinks> {
  const links: Partial<DemoLinks> = {};
  for (const b of BOOKINGS) {
    const host = HOSTS.find((h) => h.key === b.hostKey)!;
    const content = host.programs.find((p) => p.title === b.programTitle)!;
    const programId = programIds.get(`${b.hostKey}/${b.programTitle}`)!;

    let booking = await tx.booking.findFirst({ where: { touristEmail: b.touristEmail, slot: { programId } }, include: { slot: true } });
    if (!booking) {
      const slot = await ensureSlot(tx, programId, content, belgradeAt(now, b.day, content.time));
      booking = await tx.booking.create({
        data: {
          token: randomBytes(32).toString("base64url"),
          slotId: slot.id,
          touristName: b.touristName,
          touristEmail: b.touristEmail,
          guests: b.guests,
          message: b.message,
          status: b.status,
          emailVerified: true,
          finalPriceEur: b.status === "CONFIRMED" ? totalPrice(content, b.guests) : null,
        },
        include: { slot: true },
      });
    } else if (content.formerTimes?.includes(belgradeTime.format(booking.slot.startsAt))) {
      // Booked by an earlier seed at an old start time: same day, new time; the token stays.
      const oldSlotId = booking.slotId;
      const slot = await ensureSlot(tx, programId, content, belgradeAt(booking.slot.startsAt, 0, content.time));
      booking = await tx.booking.update({ where: { id: booking.id }, data: { slotId: slot.id }, include: { slot: true } });
      if ((await tx.booking.count({ where: { slotId: oldSlotId } })) === 0) await tx.slot.delete({ where: { id: oldSlotId } });
    }

    if (b.noShow) {
      const reportedAt = new Date(booking.slot.startsAt.getTime() + 3 * HOUR_MS);
      await tx.booking.update({
        where: { id: booking.id },
        data: b.noShow === "GUEST" ? { guestNoShowAt: reportedAt, hostNoShowAt: null } : { hostNoShowAt: reportedAt, guestNoShowAt: null },
      });
    }

    if (b.reviews) {
      for (const [author, r] of [["TOURIST", b.reviews.tourist], ["HOST", b.reviews.host]] as const) {
        await tx.review.upsert({
          where: { bookingId_author: { bookingId: booking.id, author } },
          create: { bookingId: booking.id, author, rating: r.rating, text: r.text },
          update: { rating: r.rating, text: r.text },
        });
      }
    }

    if (b.demo) {
      const link = `/b/${booking.token}`;
      links[b.demo] = link;
      if (!(await tx.devMail.findFirst({ where: { link } }))) {
        const when = mailDate.format(booking.slot.startsAt);
        const [subject, body] =
          b.demo === "pastBooking"
            ? [
                `Your booking is confirmed – ${b.programTitle}`,
                `${host.name} accepted your request for ${b.programTitle} on ${when}. Pay in cash on site.`,
              ]
            : [
                `Booking request sent – ${b.programTitle}`,
                `Your request for ${b.programTitle} on ${when} was sent to ${host.name}. You'll get a mail when they answer.`,
              ];
        await tx.devMail.create({ data: { to: b.touristEmail, subject, body, link } });
      }
    }
  }
  return links as DemoLinks;
}

/**
 * Copies the fake demo documents (prisma/demo-docs) into the private upload folder, where the seeded pending verifications
 * point. Their names are not UUIDs, so the orphan-upload sweep never removes them; a file an admin decision deleted comes back.
 */
export async function ensureDemoDocuments(uploadRoot: string): Promise<void> {
  await mkdir(uploadRoot, { recursive: true, mode: 0o700 });
  for (const name of DEMO_DOCUMENTS) {
    try {
      await copyFile(path.resolve("prisma", "demo-docs", name), path.join(uploadRoot, name), constants.COPYFILE_EXCL);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    }
  }
}

export async function seedDemo(prisma: PrismaClient, now: Date = new Date()): Promise<DemoLinks> {
  // Hash outside the transaction: bcrypt is slow and the SQLite connection is shared.
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_COST);
  return prisma.$transaction(
    async (tx) => {
      const { programIds } = await seedHosts(tx, now, passwordHash);
      return seedBookings(tx, now, programIds);
    },
    { maxWait: 10_000, timeout: 60_000 },
  );
}
