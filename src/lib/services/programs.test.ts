import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { at, createHost, createProgram as seedProgram, createSlot, NOW } from "@/test/fixtures";
import { TX_OPTIONS, when, type BookingError } from "./bookingCore";
import { addSlot, createProgram, type CreateProgramInput } from "./programs";

async function setupProgramLimit(plan: "STANDARD" | "PRO") {
  const host = await createHost();
  const first = await seedProgram(host.id);
  await seedProgram(host.id);
  await seedProgram(host.id);
  await prisma.$transaction(async (tx) => {
    await tx.host.update({ where: { id: host.id }, data: { plan } });
    await tx.hostLocation.create({ data: { hostId: host.id, locationId: first.locationId } });
  }, TX_OPTIONS);
  return { host, input: programInput(first.locationId) };
}

function programInput(locationId: string): CreateProgramInput {
  return {
    locationId,
    title: "Old town walk",
    description: "Walk through the old town.",
    tags: ["history", "hidden-gems"],
    priceEur: 20,
    priceMode: "PER_PERSON",
    groupType: "OPEN",
    maxGuests: 4,
    durationMinutes: 120,
    meetingPoint: "Liberty Square",
    stops: [
      { name: "Liberty Square", lat: 45.255, lng: 19.846, note: "Meet by the statue." },
      { name: "Danube Park", lat: 45.255, lng: 19.851 },
    ],
  };
}

function bookingError(code: BookingError["code"]) {
  return { name: "BookingError", code };
}

describe("createProgram", () => {
  it("rejects a fourth Standard program and reports the limit", async () => {
    const { host, input } = await setupProgramLimit("STANDARD");

    await expect(createProgram(host.id, input, NOW)).rejects.toMatchObject({
      ...bookingError("INVALID_INPUT"),
      message: expect.stringContaining("3"),
    });
    expect(await prisma.program.count({ where: { hostId: host.id } })).toBe(3);
  });

  it("returns the fourth Pro program's ID and stores its tags and ordered stops", async () => {
    const { host, input } = await setupProgramLimit("PRO");

    const id = await createProgram(host.id, input, NOW);

    const saved = await prisma.program.findUniqueOrThrow({
      where: { id },
      include: { stops: { orderBy: { order: "asc" } } },
    });
    expect(saved).toMatchObject({
      ...input,
      hostId: host.id,
      tags: "history,hidden-gems",
      stops: [
        { ...input.stops[0], order: 0 },
        { ...input.stops[1], order: 1, note: "" },
      ],
    });
    expect(await prisma.program.count({ where: { hostId: host.id } })).toBe(4);
  });

  it("rejects a location unassigned to the host", async () => {
    const host = await createHost();
    const existing = await seedProgram(host.id);

    await expect(createProgram(host.id, programInput(existing.locationId), NOW))
      .rejects.toMatchObject(bookingError("FORBIDDEN"));
  });

  it("validates program fields before saving", async () => {
    const { host, input } = await setupProgramLimit("PRO");
    const invalidFields: Partial<CreateProgramInput>[] = [
      { title: " " },
      { priceEur: Infinity },
      { priceEur: 0 },
      { maxGuests: 0 },
      { maxGuests: 2.5 },
      { durationMinutes: -1 },
      { durationMinutes: 2.5 },
      { tags: ["unknown" as CreateProgramInput["tags"][number]] },
    ];

    for (const fields of invalidFields) {
      await expect(createProgram(host.id, { ...input, ...fields }, NOW))
        .rejects.toMatchObject(bookingError("INVALID_INPUT"));
    }
    expect(await prisma.program.count({ where: { hostId: host.id } })).toBe(3);
  });
});

async function setupSlots() {
  const host = await createHost();
  const program = await seedProgram(host.id);
  const slot = await createSlot(program.id, at("10:00"), at("12:00"));
  return { host, program, slot };
}

describe("addSlot", () => {
  it("reports the existing slot's formatted start when there is an overlap", async () => {
    const { host, program, slot } = await setupSlots();

    await expect(addSlot(host.id, program.id, at("11:00"), NOW)).rejects.toMatchObject({
      ...bookingError("INVALID_INPUT"),
      message: `Conflicts with the slot on ${when(slot.startsAt)}.`,
    });
  });

  it("allows the exact buffer gap and returns the saved slot ID", async () => {
    const { host, program } = await setupSlots();

    const id = await addSlot(host.id, program.id, at("12:30"), NOW);

    expect(await prisma.slot.findUniqueOrThrow({ where: { id } })).toMatchObject({
      programId: program.id,
      startsAt: at("12:30"),
      endsAt: at("14:30"),
    });
  });

  it("rejects a gap one minute shorter than the buffer", async () => {
    const { host, program } = await setupSlots();

    await expect(addSlot(host.id, program.id, at("12:29"), NOW))
      .rejects.toMatchObject(bookingError("INVALID_INPUT"));
  });

  it("checks conflicts across programs owned by the same host", async () => {
    const { host, slot } = await setupSlots();
    const other = await seedProgram(host.id);

    await expect(addSlot(host.id, other.id, at("10:00"), NOW)).rejects.toMatchObject({
      ...bookingError("INVALID_INPUT"),
      message: `Conflicts with the slot on ${when(slot.startsAt)}.`,
    });
  });

  it("forbids adding a slot to another host's program", async () => {
    const { program } = await setupSlots();
    const other = await createHost();

    await expect(addSlot(other.id, program.id, at("15:00"), NOW))
      .rejects.toMatchObject(bookingError("FORBIDDEN"));
  });

  it.each([at("07:59"), NOW, new Date(NaN)])("rejects an invalid or non-future start (%s)", async (startsAt) => {
    const { host, program } = await setupSlots();

    await expect(addSlot(host.id, program.id, startsAt, NOW))
      .rejects.toMatchObject(bookingError("INVALID_INPUT"));
  });
});
