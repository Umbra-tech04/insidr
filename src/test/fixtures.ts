// Prisma fixtures for db tests. They write directly (no services), so tests can set up any state.
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import type { BookingStatus } from "@/lib/domain/bookingStatus";
import type { GroupType } from "@/lib/domain/capacity";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A fixed Belgrade (CET, +01:00) time on 2026-12-10 unless another day is given. */
export const at = (time: string, day = "2026-12-10") => new Date(`${day}T${time}:00+01:00`);

/** The default "now" for booking tests: before every slot of the day. */
export const NOW = at("08:00");

export async function createHost(
  opts: { email?: string; name?: string; phone?: string | null; active?: boolean } = {},
) {
  const host = await prisma.host.create({
    data: {
      email: opts.email ?? `host-${randomUUID()}@example.com`,
      passwordHash: "not-a-real-hash",
      name: opts.name ?? "Test Host",
      phone: opts.phone === undefined ? "+381 60 111 2222" : opts.phone,
    },
  });
  const active = opts.active ?? true;
  await prisma.subscriptionPeriod.create({
    data: {
      hostId: host.id,
      plan: "STANDARD",
      pricePaid: 5,
      startsAt: new Date(NOW.getTime() - (active ? 10 : 60) * DAY_MS),
      endsAt: new Date(NOW.getTime() + (active ? 20 : -30) * DAY_MS),
    },
  });
  return host;
}

export async function createProgram(
  hostId: string,
  opts: {
    title?: string;
    groupType?: GroupType;
    maxGuests?: number;
    priceEur?: number;
    priceMode?: "PER_PERSON" | "PER_GROUP";
  } = {},
) {
  const slug = `loc-${randomUUID()}`;
  const location = await prisma.location.create({ data: { slug, name: "Novi Sad", kind: "CITY" } });
  return prisma.program.create({
    data: {
      hostId,
      locationId: location.id,
      title: opts.title ?? "Test program",
      description: "A test program.",
      priceEur: opts.priceEur ?? 20,
      priceMode: opts.priceMode ?? "PER_PERSON",
      groupType: opts.groupType ?? "OPEN",
      maxGuests: opts.maxGuests ?? 4,
      durationMinutes: 120,
      meetingPoint: "Liberty Square",
    },
  });
}

export async function createSlot(programId: string, startsAt: Date, endsAt: Date) {
  return prisma.slot.create({ data: { programId, startsAt, endsAt } });
}

export async function createBooking(
  slotId: string,
  opts: {
    status?: BookingStatus;
    guests?: number;
    touristName?: string;
    touristEmail?: string;
    touristPhone?: string | null;
    counterSlotId?: string | null;
    counterPriceEur?: number | null;
    finalPriceEur?: number | null;
  } = {},
) {
  const status = opts.status ?? "REQUESTED";
  return prisma.booking.create({
    data: {
      token: randomUUID().replace(/-/g, "") + randomUUID().replace(/-/g, ""),
      slotId,
      touristName: opts.touristName ?? "Test Guest",
      touristEmail: opts.touristEmail ?? `guest-${randomUUID()}@example.com`,
      touristPhone: opts.touristPhone ?? null,
      guests: opts.guests ?? 2,
      status,
      emailVerified: status !== "EMAIL_PENDING",
      counterSlotId: opts.counterSlotId ?? null,
      counterPriceEur: opts.counterPriceEur ?? null,
      finalPriceEur: opts.finalPriceEur ?? null,
    },
  });
}
