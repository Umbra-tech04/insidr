import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { adminStats } from "@/lib/ui/adminStats";
import { at, createBooking, createHost, createProgram, createSlot, NOW } from "./fixtures";

describe("adminStats", () => {
  it("is all zeros on an empty database", async () => {
    expect(await adminStats(NOW)).toEqual({
      pending: 0,
      hosts: 0,
      verified: 0,
      paying: 0,
      bookings: 0,
      waiting: 0,
      reviews: 0,
      avgRating: null,
    });
  });

  it("counts verifications, hosts, paying hosts, bookings and tourist reviews", async () => {
    const eva = await createHost();
    const ana = await createHost();
    await createHost({ active: false });
    const program = await createProgram(eva.id);
    const slot = await createSlot(program.id, at("10:00"), at("12:00"));
    const { locationId } = program;
    await prisma.verification.createMany({
      data: [
        { hostId: eva.id, locationId, status: "APPROVED" },
        { hostId: eva.id, locationId, status: "APPROVED" }, // a second approval is still one verified host
        { hostId: ana.id, locationId, status: "PENDING" },
        { hostId: ana.id, locationId, status: "REJECTED" },
      ],
    });
    const done = await createBooking(slot.id, { status: "COMPLETED" });
    const confirmed = await createBooking(slot.id, { status: "CONFIRMED" });
    for (const status of ["REQUESTED", "COUNTER_OFFERED", "EMAIL_PENDING", "DECLINED", "CANCELLED"] as const)
      await createBooking(slot.id, { status });
    await prisma.review.createMany({
      data: [
        { bookingId: done.id, author: "TOURIST", rating: 5 },
        { bookingId: confirmed.id, author: "TOURIST", rating: 4 },
        { bookingId: done.id, author: "HOST", rating: 1 }, // a host rating a guest is not a tour review
      ],
    });

    expect(await adminStats(NOW)).toEqual({
      pending: 1,
      hosts: 3,
      verified: 1,
      paying: 2,
      bookings: 2,
      waiting: 2,
      reviews: 2,
      avgRating: 4.5,
    });
  });

  it("does not count a request as waiting once its time has passed", async () => {
    const host = await createHost();
    const program = await createProgram(host.id);
    const morning = await createSlot(program.id, at("10:00"), at("12:00"));
    const evening = await createSlot(program.id, at("18:00"), at("20:00"));
    await createBooking(morning.id, { status: "REQUESTED" });
    await createBooking(morning.id, { status: "COUNTER_OFFERED", counterPriceEur: 30 });
    await createBooking(morning.id, { status: "COUNTER_OFFERED", counterSlotId: evening.id }); // still open: offered the evening
    await createBooking(evening.id, { status: "REQUESTED" });

    expect((await adminStats(at("09:00"))).waiting).toBe(4);
    expect((await adminStats(at("13:00"))).waiting).toBe(2);
    expect((await adminStats(at("19:00"))).waiting).toBe(0);
  });

  it("stops counting a host as paying once their last period has ended", async () => {
    await createHost();
    expect((await adminStats(at("08:00", "2026-12-31"))).paying).toBe(0);
  });
});
