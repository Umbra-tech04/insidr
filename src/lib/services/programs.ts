import { prisma } from "@/lib/db";
import { canAddProgram, PLAN_LIMITS, type Plan } from "@/lib/domain/plans";
import { findConflict } from "@/lib/domain/slots";
import type { Tag } from "@/lib/domain/tags";
import { BookingError, TX_OPTIONS, when } from "./bookingCore";

const MS_PER_MINUTE = 60_000;

export type CreateProgramInput = {
  locationId: string;
  title: string;
  description: string;
  tags: Tag[];
  priceEur: number;
  priceMode: "PER_PERSON" | "PER_GROUP";
  groupType: "PRIVATE" | "OPEN";
  maxGuests: number;
  durationMinutes: number;
  meetingPoint: string;
  stops: { name: string; lat: number; lng: number; note?: string }[];
};

export function createProgram(hostId: string, i: CreateProgramInput, now = new Date()): Promise<string> {
  // Program limits use the stored plan and do not depend on the current time.
  void now;

  return prisma.$transaction(async (tx) => {
    const host = await tx.host.findUnique({ where: { id: hostId }, select: { plan: true } });
    if (!host) throw new BookingError("NOT_FOUND", "Host not found.");

    const plan = host.plan as Plan;
    const count = await tx.program.count({ where: { hostId } });
    if (!canAddProgram(plan, count)) {
      const planName = plan === "STANDARD" ? "Standard" : "Pro";
      throw new BookingError("INVALID_INPUT", `${planName} allows ${PLAN_LIMITS[plan].programs} programs.`);
    }

    const location = await tx.hostLocation.findUnique({
      where: { hostId_locationId: { hostId, locationId: i.locationId } },
      select: { id: true },
    });
    if (!location) throw new BookingError("FORBIDDEN", "This location is not assigned to the host.");

    if (!i.title.trim()) throw new BookingError("INVALID_INPUT", "Program title is required.");
    if (!Number.isFinite(i.priceEur) || i.priceEur <= 0) {
      throw new BookingError("INVALID_INPUT", "Price must be a positive finite number.");
    }
    if (!Number.isInteger(i.maxGuests) || i.maxGuests <= 0) {
      throw new BookingError("INVALID_INPUT", "Maximum guests must be a positive integer.");
    }
    if (!Number.isInteger(i.durationMinutes) || i.durationMinutes <= 0) {
      throw new BookingError("INVALID_INPUT", "Duration must be a positive integer.");
    }
    const known = new Set((await tx.category.findMany({ select: { slug: true } })).map((c) => c.slug));
    if (!i.tags.every((tag) => known.has(tag))) throw new BookingError("INVALID_INPUT", "Program tags must be valid.");

    const program = await tx.program.create({
      data: {
        hostId,
        locationId: i.locationId,
        title: i.title,
        description: i.description,
        tags: i.tags.join(","),
        priceEur: i.priceEur,
        priceMode: i.priceMode,
        groupType: i.groupType,
        maxGuests: i.maxGuests,
        durationMinutes: i.durationMinutes,
        meetingPoint: i.meetingPoint,
        stops: { create: i.stops.map((stop, order) => ({ ...stop, order })) },
      },
      select: { id: true },
    });
    return program.id;
  }, TX_OPTIONS);
}

export function addSlot(hostId: string, programId: string, startsAt: Date, now = new Date()): Promise<string> {
  return prisma.$transaction(async (tx) => {
    const program = await tx.program.findUnique({
      where: { id: programId },
      select: { hostId: true, durationMinutes: true, host: { select: { bufferMinutes: true } } },
    });
    if (!program) throw new BookingError("NOT_FOUND", "Program not found.");
    if (program.hostId !== hostId) {
      throw new BookingError("FORBIDDEN", "This program belongs to another host.");
    }
    if (!Number.isFinite(startsAt.getTime()) || startsAt <= now) {
      throw new BookingError("INVALID_INPUT", "The slot must start in the future.");
    }

    const endsAt = new Date(startsAt.getTime() + program.durationMinutes * MS_PER_MINUTE);
    const existing = await tx.slot.findMany({
      where: { program: { hostId } },
      select: { startsAt: true, endsAt: true },
    });
    const conflict = findConflict({ startsAt, endsAt }, existing, program.host.bufferMinutes);
    if (conflict) {
      throw new BookingError("INVALID_INPUT", `Conflicts with the slot on ${when(conflict.startsAt)}.`);
    }

    const slot = await tx.slot.create({
      data: { programId, startsAt, endsAt },
      select: { id: true },
    });
    return slot.id;
  }, TX_OPTIONS);
}
