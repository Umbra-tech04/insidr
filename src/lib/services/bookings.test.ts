import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import type { BookingStatus } from "@/lib/domain/bookingStatus";
import type { GroupType } from "@/lib/domain/capacity";
import { at, createBooking, createHost, createProgram, createSlot, NOW } from "@/test/fixtures";
import { BookingError, cancel, hostRespond, touristAcceptCounter } from "./bookings";

const TITLE = "Night food walk";
const HOST_EMAIL = "milena@example.com";

async function setup(
  opts: {
    groupType?: GroupType;
    maxGuests?: number;
    priceEur?: number;
    priceMode?: "PER_PERSON" | "PER_GROUP";
    hostActive?: boolean;
  } = {},
) {
  const host = await createHost({ email: HOST_EMAIL, name: "Milena", active: opts.hostActive });
  const program = await createProgram(host.id, {
    title: TITLE,
    groupType: opts.groupType ?? "OPEN",
    maxGuests: opts.maxGuests ?? 4,
    priceEur: opts.priceEur ?? 20,
    priceMode: opts.priceMode ?? "PER_PERSON",
  });
  const X = await createSlot(program.id, at("10:00"), at("12:00"));
  const Y = await createSlot(program.id, at("14:00"), at("16:00"));
  return { host, program, X, Y };
}

async function expectBookingError(promise: Promise<unknown>, code: BookingError["code"]) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(BookingError);
  expect((error as BookingError).code).toBe(code);
}

const booking = (id: string) => prisma.booking.findUniqueOrThrow({ where: { id } });
const statusOf = async (id: string) => (await booking(id)).status;
const allMails = () => prisma.devMail.findMany({ orderBy: { createdAt: "asc" } });

describe("hostRespond: ACCEPT", () => {
  it("confirms a REQUESTED booking and mails the tourist", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id, { guests: 3, touristEmail: "guest@example.com" });
    await hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW);
    expect(await statusOf(b.id)).toBe("CONFIRMED");
    const mails = await allMails();
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({
      to: "guest@example.com",
      subject: `Your booking is confirmed – ${TITLE}`,
      link: `/b/${b.token}`,
    });
  });

  it("sets the total price for a per-person program: price x guests", async () => {
    const { host, X } = await setup({ priceEur: 20, priceMode: "PER_PERSON" });
    const b = await createBooking(X.id, { guests: 3 });
    await hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW);
    expect((await booking(b.id)).finalPriceEur).toBe(60);
  });

  it("sets the program price for a per-group program", async () => {
    const { host, X } = await setup({ priceEur: 50, priceMode: "PER_GROUP" });
    const b = await createBooking(X.id, { guests: 3 });
    await hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW);
    expect((await booking(b.id)).finalPriceEur).toBe(50);
  });

  it("declines the other pending requests of a private slot and mails each tourist", async () => {
    const { host, X, Y } = await setup({ groupType: "PRIVATE" });
    const b = await createBooking(X.id, { guests: 2 });
    const others = [
      await createBooking(X.id, { status: "REQUESTED", touristEmail: "r@example.com" }),
      await createBooking(X.id, { status: "COUNTER_OFFERED", counterPriceEur: 30, touristEmail: "c@example.com" }),
      await createBooking(X.id, { status: "EMAIL_PENDING", touristEmail: "e@example.com" }),
    ];
    const elsewhere = await createBooking(Y.id, { status: "REQUESTED" });

    await hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW);

    for (const o of others) expect(await statusOf(o.id)).toBe("DECLINED");
    expect(await statusOf(elsewhere.id)).toBe("REQUESTED");
    const mails = await allMails();
    for (const o of others) {
      expect(mails).toContainEqual(
        expect.objectContaining({
          to: o.touristEmail,
          subject: `This time slot is no longer available – ${TITLE}`,
          link: `/b/${o.token}`,
        }),
      );
    }
    expect(mails).toHaveLength(4);
  });

  it("keeps a guest who was offered another time when the private slot they first asked for is agreed", async () => {
    const { host, X, Y } = await setup({ groupType: "PRIVATE" });
    const ana = await createBooking(X.id, { touristEmail: "ana@example.com" });
    const ben = await createBooking(X.id, { status: "COUNTER_OFFERED", counterSlotId: Y.id, touristEmail: "ben@example.com" });

    await hostRespond(host.id, ana.id, { kind: "ACCEPT" }, NOW);

    expect(await statusOf(ben.id)).toBe("COUNTER_OFFERED");
    expect((await allMails()).map((m) => m.to)).toEqual(["ana@example.com"]);
  });

  it("declines a guest who was offered the private slot that another guest just agreed", async () => {
    const { host, X, Y } = await setup({ groupType: "PRIVATE" });
    const ana = await createBooking(X.id, { touristEmail: "ana@example.com" });
    const ben = await createBooking(Y.id, { status: "COUNTER_OFFERED", counterSlotId: X.id, touristEmail: "ben@example.com" });

    await hostRespond(host.id, ana.id, { kind: "ACCEPT" }, NOW);

    expect(await statusOf(ben.id)).toBe("DECLINED");
  });

  it("stores a total in whole cents for a price with decimals", async () => {
    const { host, X } = await setup({ priceEur: 33.3 });
    const b = await createBooking(X.id, { guests: 3 });
    await hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW);
    expect((await booking(b.id)).finalPriceEur).toBe(99.9);
  });

  it("rejects an accept that would exceed an open slot's capacity, and sends no mail", async () => {
    const { host, X } = await setup({ maxGuests: 2 });
    const first = await createBooking(X.id, { guests: 2 });
    const second = await createBooking(X.id, { guests: 1 });
    await hostRespond(host.id, first.id, { kind: "ACCEPT" }, NOW);
    await expectBookingError(hostRespond(host.id, second.id, { kind: "ACCEPT" }, NOW), "FULL");
    expect(await statusOf(second.id)).toBe("REQUESTED");
    const confirmed = await prisma.booking.aggregate({
      where: { slotId: X.id, status: "CONFIRMED" },
      _sum: { guests: true },
    });
    expect(confirmed._sum.guests).toBe(2);
    expect(await allMails()).toHaveLength(1);
  });

  it("rejects an accept on a private slot that already has an agreement", async () => {
    const { host, X } = await setup({ groupType: "PRIVATE" });
    await createBooking(X.id, { status: "CONFIRMED" });
    const b = await createBooking(X.id, { status: "REQUESTED" });
    await expectBookingError(hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW), "FULL");
    expect(await statusOf(b.id)).toBe("REQUESTED");
    expect(await allMails()).toHaveLength(0);
  });

  it("confirms exactly one of two concurrent accepts for the last spot; the other gets FULL", async () => {
    const { host, X } = await setup({ maxGuests: 2 });
    const a = await createBooking(X.id, { guests: 2 });
    const b = await createBooking(X.id, { guests: 2 });
    const results = await Promise.allSettled([
      hostRespond(host.id, a.id, { kind: "ACCEPT" }, NOW),
      hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(BookingError);
    expect((rejected[0].reason as BookingError).code).toBe("FULL");
    expect(await prisma.booking.count({ where: { slotId: X.id, status: "CONFIRMED" } })).toBe(1);
  });

  it("forbids another host from responding", async () => {
    const { X } = await setup();
    const other = await createHost({ email: "other@example.com" });
    const b = await createBooking(X.id);
    await expectBookingError(hostRespond(other.id, b.id, { kind: "ACCEPT" }, NOW), "FORBIDDEN");
    expect(await statusOf(b.id)).toBe("REQUESTED");
    expect(await allMails()).toHaveLength(0);
  });

  it("reports NOT_FOUND for an unknown booking", async () => {
    const { host } = await setup();
    await expectBookingError(hostRespond(host.id, "missing", { kind: "ACCEPT" }, NOW), "NOT_FOUND");
  });

  it.each<BookingStatus>(["EMAIL_PENDING", "COUNTER_OFFERED", "DECLINED", "CANCELLED"])(
    "rejects ACCEPT from %s with BAD_STATE",
    async (status) => {
      const { host, X } = await setup();
      const b = await createBooking(X.id, { status });
      await expectBookingError(hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW), "BAD_STATE");
      expect(await statusOf(b.id)).toBe(status);
      expect(await allMails()).toHaveLength(0);
    },
  );

  it("rejects a repeated ACCEPT with BAD_STATE and sends no second mail", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id);
    await hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW);
    await expectBookingError(hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW), "BAD_STATE");
    expect(await allMails()).toHaveLength(1);
  });

  it("rejects ACCEPT once the slot has started", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id);
    await expectBookingError(hostRespond(host.id, b.id, { kind: "ACCEPT" }, at("10:00")), "BAD_STATE");
    expect(await statusOf(b.id)).toBe("REQUESTED");
  });

  it("lets a host with an expired subscription accept an existing request", async () => {
    const { host, X } = await setup({ hostActive: false });
    const b = await createBooking(X.id);
    await hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW);
    expect(await statusOf(b.id)).toBe("CONFIRMED");
  });
});

describe("hostRespond: DECLINE", () => {
  it("declines a REQUESTED booking, stores the reply and mails the tourist", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id, { touristEmail: "guest@example.com" });
    await hostRespond(host.id, b.id, { kind: "DECLINE", reply: "Sorry, I am away that day." }, NOW);
    const after = await booking(b.id);
    expect(after.status).toBe("DECLINED");
    expect(after.hostReply).toBe("Sorry, I am away that day.");
    expect(await allMails()).toEqual([
      expect.objectContaining({
        to: "guest@example.com",
        subject: `Your booking request was declined – ${TITLE}`,
        link: `/b/${b.token}`,
      }),
    ]);
  });

  it("declines a COUNTER_OFFERED booking (withdraws the counter offer)", async () => {
    const { host, X, Y } = await setup();
    const b = await createBooking(X.id, { status: "COUNTER_OFFERED", counterSlotId: Y.id });
    await hostRespond(host.id, b.id, { kind: "DECLINE" }, NOW);
    expect(await statusOf(b.id)).toBe("DECLINED");
  });

  it.each<BookingStatus>(["EMAIL_PENDING", "CONFIRMED", "DECLINED", "CANCELLED"])(
    "rejects DECLINE from %s with BAD_STATE",
    async (status) => {
      const { host, X } = await setup();
      const b = await createBooking(X.id, { status });
      await expectBookingError(hostRespond(host.id, b.id, { kind: "DECLINE" }, NOW), "BAD_STATE");
      expect(await statusOf(b.id)).toBe(status);
      expect(await allMails()).toHaveLength(0);
    },
  );
});

describe("hostRespond: COUNTER", () => {
  it("offers another slot and price, stores them and mails the tourist", async () => {
    const { host, X, Y } = await setup();
    const b = await createBooking(X.id, { touristEmail: "guest@example.com" });
    await hostRespond(host.id, b.id, { kind: "COUNTER", slotId: Y.id, priceEur: 50, reply: "Afternoon?" }, NOW);
    const after = await booking(b.id);
    expect(after).toMatchObject({
      status: "COUNTER_OFFERED",
      counterSlotId: Y.id,
      counterPriceEur: 50,
      hostReply: "Afternoon?",
    });
    expect(await allMails()).toEqual([
      expect.objectContaining({
        to: "guest@example.com",
        subject: `Milena suggested a change – ${TITLE}`,
        link: `/b/${b.token}`,
      }),
    ]);
  });

  it("allows a price-only counter offer", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id);
    await hostRespond(host.id, b.id, { kind: "COUNTER", priceEur: 45 }, NOW);
    expect(await booking(b.id)).toMatchObject({ counterSlotId: null, counterPriceEur: 45 });
  });

  it("allows a slot-only counter offer", async () => {
    const { host, X, Y } = await setup();
    const b = await createBooking(X.id);
    await hostRespond(host.id, b.id, { kind: "COUNTER", slotId: Y.id }, NOW);
    expect(await booking(b.id)).toMatchObject({ counterSlotId: Y.id, counterPriceEur: null });
  });

  it("rejects a slot of another program with INVALID_INPUT", async () => {
    const { host, X } = await setup();
    const otherProgram = await createProgram(host.id, { title: "Fortress tour" });
    const Z = await createSlot(otherProgram.id, at("14:00", "2026-12-11"), at("16:00", "2026-12-11"));
    const b = await createBooking(X.id);
    await expectBookingError(hostRespond(host.id, b.id, { kind: "COUNTER", slotId: Z.id }, NOW), "INVALID_INPUT");
    expect(await statusOf(b.id)).toBe("REQUESTED");
    expect(await allMails()).toHaveLength(0);
  });

  it.each([
    ["neither slot nor price", {}],
    ["the original slot", { useOriginalSlot: true }],
    ["a zero price", { priceEur: 0 }],
    ["a negative price", { priceEur: -5 }],
  ] as const)("rejects a counter offer with %s as INVALID_INPUT", async (_label, input) => {
    const { host, X } = await setup();
    const b = await createBooking(X.id);
    const action = {
      kind: "COUNTER" as const,
      ...("useOriginalSlot" in input ? { slotId: X.id } : {}),
      ...("priceEur" in input ? { priceEur: input.priceEur } : {}),
    };
    await expectBookingError(hostRespond(host.id, b.id, action, NOW), "INVALID_INPUT");
    expect(await statusOf(b.id)).toBe("REQUESTED");
    expect(await allMails()).toHaveLength(0);
  });

  it("rejects a past counter slot with NOT_BOOKABLE", async () => {
    const { host, program, X } = await setup();
    const past = await createSlot(program.id, at("06:00"), at("07:00"));
    const b = await createBooking(X.id);
    await expectBookingError(hostRespond(host.id, b.id, { kind: "COUNTER", slotId: past.id }, NOW), "NOT_BOOKABLE");
  });

  it("rejects a private counter slot that already has an agreement with FULL", async () => {
    const { host, X, Y } = await setup({ groupType: "PRIVATE" });
    await createBooking(Y.id, { status: "CONFIRMED" });
    const b = await createBooking(X.id);
    await expectBookingError(hostRespond(host.id, b.id, { kind: "COUNTER", slotId: Y.id }, NOW), "FULL");
  });

  it("rejects an open counter slot without room for the party with FULL", async () => {
    const { host, X, Y } = await setup({ maxGuests: 4 });
    await createBooking(Y.id, { status: "CONFIRMED", guests: 3 });
    const b = await createBooking(X.id, { guests: 2 });
    await expectBookingError(hostRespond(host.id, b.id, { kind: "COUNTER", slotId: Y.id }, NOW), "FULL");
  });

  it("does not reserve the counter slot: another request for it can still be accepted", async () => {
    const { host, X, Y } = await setup({ maxGuests: 4 });
    const b = await createBooking(X.id, { guests: 4 });
    await hostRespond(host.id, b.id, { kind: "COUNTER", slotId: Y.id }, NOW);
    const r = await createBooking(Y.id, { guests: 4 });
    await hostRespond(host.id, r.id, { kind: "ACCEPT" }, NOW);
    expect(await statusOf(r.id)).toBe("CONFIRMED");
  });

  it("rejects a second counter offer on a COUNTER_OFFERED booking with BAD_STATE", async () => {
    const { host, X, Y } = await setup();
    const b = await createBooking(X.id, { status: "COUNTER_OFFERED", counterSlotId: Y.id });
    await expectBookingError(hostRespond(host.id, b.id, { kind: "COUNTER", priceEur: 30 }, NOW), "BAD_STATE");
  });
});

describe("touristAcceptCounter", () => {
  async function counterSetup(opts: Parameters<typeof setup>[0] = {}, counterPriceEur: number | null = 50) {
    const s = await setup(opts);
    const b = await createBooking(s.X.id, {
      status: "COUNTER_OFFERED",
      guests: 3,
      counterSlotId: s.Y.id,
      counterPriceEur,
      touristEmail: "guest@example.com",
    });
    return { ...s, b };
  }

  it("confirms the booking on the offered slot and mails the host", async () => {
    const { Y, b } = await counterSetup();
    await touristAcceptCounter(b.token, NOW);
    const after = await booking(b.id);
    expect(after.status).toBe("CONFIRMED");
    expect(after.slotId).toBe(Y.id);
    expect(await allMails()).toEqual([
      expect.objectContaining({ to: HOST_EMAIL, subject: `Counter offer accepted – ${TITLE}`, link: "/host" }),
    ]);
  });

  it("uses the counter price as the total price, regardless of the party size", async () => {
    const { b } = await counterSetup({}, 50);
    await touristAcceptCounter(b.token, NOW);
    expect((await booking(b.id)).finalPriceEur).toBe(50);
  });

  it("falls back to the program price rule when only the slot was countered", async () => {
    const { b } = await counterSetup({ priceEur: 20, priceMode: "PER_PERSON" }, null);
    await touristAcceptCounter(b.token, NOW);
    expect((await booking(b.id)).finalPriceEur).toBe(60);
  });

  it("declines the booking and throws FULL when the open counter slot filled up meanwhile", async () => {
    const { Y, b } = await counterSetup({ maxGuests: 4 });
    await createBooking(Y.id, { status: "CONFIRMED", guests: 2 });
    await expectBookingError(touristAcceptCounter(b.token, NOW), "FULL");
    expect(await statusOf(b.id)).toBe("DECLINED");
    expect(await allMails()).toEqual([
      expect.objectContaining({
        to: "guest@example.com",
        subject: `This time slot is no longer available – ${TITLE}`,
        link: `/b/${b.token}`,
      }),
    ]);
  });

  it("declines the booking and throws FULL when the private counter slot got an agreement", async () => {
    const { Y, b } = await counterSetup({ groupType: "PRIVATE" });
    await createBooking(Y.id, { status: "CONFIRMED" });
    await expectBookingError(touristAcceptCounter(b.token, NOW), "FULL");
    expect(await statusOf(b.id)).toBe("DECLINED");
  });

  it("declines the other pending requests of the private counter slot and mails each tourist", async () => {
    const { Y, b } = await counterSetup({ groupType: "PRIVATE" });
    const others = [
      await createBooking(Y.id, { status: "REQUESTED" }),
      await createBooking(Y.id, { status: "EMAIL_PENDING" }),
      await createBooking(Y.id, { status: "COUNTER_OFFERED", counterPriceEur: 30 }),
    ];
    await touristAcceptCounter(b.token, NOW);
    const mails = await allMails();
    for (const o of others) {
      expect(await statusOf(o.id)).toBe("DECLINED");
      expect(mails).toContainEqual(
        expect.objectContaining({ to: o.touristEmail, subject: `This time slot is no longer available – ${TITLE}` }),
      );
    }
  });

  it("confirms exactly one of a concurrent counter accept and host accept for the last spots", async () => {
    const { host, Y, b } = await counterSetup({ maxGuests: 4 });
    const r = await createBooking(Y.id, { guests: 3 });
    const results = await Promise.allSettled([
      touristAcceptCounter(b.token, NOW),
      hostRespond(host.id, r.id, { kind: "ACCEPT" }, NOW),
    ]);
    const rejected = results.filter((x): x is PromiseRejectedResult => x.status === "rejected");
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(BookingError);
    expect((rejected[0].reason as BookingError).code).toBe("FULL");
    expect(await prisma.booking.count({ where: { slotId: Y.id, status: "CONFIRMED" } })).toBe(1);
  });

  it("reports NOT_FOUND for an unknown token", async () => {
    await counterSetup();
    await expectBookingError(touristAcceptCounter("no-such-token", NOW), "NOT_FOUND");
  });

  it("rejects a repeated call with BAD_STATE and sends no second mail", async () => {
    const { b } = await counterSetup();
    await touristAcceptCounter(b.token, NOW);
    await expectBookingError(touristAcceptCounter(b.token, NOW), "BAD_STATE");
    expect(await allMails()).toHaveLength(1);
  });

  it("rejects a booking that is not COUNTER_OFFERED with BAD_STATE", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "REQUESTED" });
    await expectBookingError(touristAcceptCounter(b.token, NOW), "BAD_STATE");
    expect(await statusOf(b.id)).toBe("REQUESTED");
  });

  it("rejects the call once the offered slot has started", async () => {
    const { b } = await counterSetup();
    await expectBookingError(touristAcceptCounter(b.token, at("14:00")), "BAD_STATE");
    expect(await statusOf(b.id)).toBe("COUNTER_OFFERED");
  });
});

describe("cancel", () => {
  it.each<BookingStatus>(["REQUESTED", "COUNTER_OFFERED", "CONFIRMED"])(
    "lets the tourist cancel a %s booking before the start and mails the host",
    async (status) => {
      const { X } = await setup();
      const b = await createBooking(X.id, { status });
      await cancel({ token: b.token }, b.id, NOW);
      expect(await statusOf(b.id)).toBe("CANCELLED");
      expect(await allMails()).toEqual([
        expect.objectContaining({ to: HOST_EMAIL, subject: `Booking cancelled by the guest – ${TITLE}`, link: "/host" }),
      ]);
    },
  );

  it("lets the tourist reject a counter offer by cancelling it", async () => {
    const { X, Y } = await setup();
    const b = await createBooking(X.id, { status: "COUNTER_OFFERED", counterSlotId: Y.id, counterPriceEur: 50 });
    await cancel({ token: b.token }, b.id, NOW);
    expect(await statusOf(b.id)).toBe("CANCELLED");
    expect(await allMails()).toEqual([expect.objectContaining({ to: HOST_EMAIL })]);
  });

  it("lets the host cancel a CONFIRMED booking and mails the tourist", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED", touristEmail: "guest@example.com" });
    await cancel({ hostId: host.id }, b.id, NOW);
    expect(await statusOf(b.id)).toBe("CANCELLED");
    expect(await allMails()).toEqual([
      expect.objectContaining({
        to: "guest@example.com",
        subject: `Your booking was cancelled – ${TITLE}`,
        link: `/b/${b.token}`,
      }),
    ]);
  });

  it.each<BookingStatus>(["REQUESTED", "COUNTER_OFFERED"])(
    "rejects a host cancel of a %s booking with BAD_STATE",
    async (status) => {
      const { host, X } = await setup();
      const b = await createBooking(X.id, { status });
      await expectBookingError(cancel({ hostId: host.id }, b.id, NOW), "BAD_STATE");
      expect(await statusOf(b.id)).toBe(status);
      expect(await allMails()).toHaveLength(0);
    },
  );

  it.each<BookingStatus>(["EMAIL_PENDING", "DECLINED", "CANCELLED", "EXPIRED"])(
    "rejects a tourist cancel of a %s booking with BAD_STATE and sends no mail",
    async (status) => {
      const { X } = await setup();
      const b = await createBooking(X.id, { status });
      await expectBookingError(cancel({ token: b.token }, b.id, NOW), "BAD_STATE");
      expect(await statusOf(b.id)).toBe(status);
      expect(await allMails()).toHaveLength(0);
    },
  );

  it("rejects a cancel after the start, by the tourist or by the host", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await expectBookingError(cancel({ token: b.token }, b.id, at("10:30")), "BAD_STATE");
    await expectBookingError(cancel({ hostId: host.id }, b.id, at("10:30")), "BAD_STATE");
    expect(await statusOf(b.id)).toBe("CONFIRMED");
  });

  it("frees the capacity of a cancelled CONFIRMED booking", async () => {
    const { host, X } = await setup({ maxGuests: 2 });
    const c1 = await createBooking(X.id, { status: "CONFIRMED", guests: 1 });
    await createBooking(X.id, { status: "CONFIRMED", guests: 1 });
    const r = await createBooking(X.id, { status: "REQUESTED", guests: 1 });
    await cancel({ token: c1.token }, c1.id, NOW);
    await hostRespond(host.id, r.id, { kind: "ACCEPT" }, NOW);
    expect(await statusOf(r.id)).toBe("CONFIRMED");
  });

  it("forbids another host and reports NOT_FOUND for an unknown token", async () => {
    const { X } = await setup();
    const other = await createHost({ email: "other@example.com" });
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await expectBookingError(cancel({ hostId: other.id }, b.id, NOW), "FORBIDDEN");
    await expectBookingError(cancel({ token: "no-such-token" }, b.id, NOW), "NOT_FOUND");
    expect(await statusOf(b.id)).toBe("CONFIRMED");
  });

  it("forbids a valid token that belongs to another booking", async () => {
    const { X } = await setup();
    const mine = await createBooking(X.id, { status: "REQUESTED" });
    const theirs = await createBooking(X.id, { status: "REQUESTED" });
    await expectBookingError(cancel({ token: mine.token }, theirs.id, NOW), "FORBIDDEN");
    expect(await statusOf(theirs.id)).toBe("REQUESTED");
  });
});
