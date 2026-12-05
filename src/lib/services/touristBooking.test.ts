import { afterEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db";
import type { BookingStatus } from "@/lib/domain/bookingStatus";
import { at, createBooking, createHost, createProgram, createSlot, NOW } from "@/test/fixtures";
import { BookingError } from "./bookingCore";
import { addReview, endSlotNow, getBookingForTourist } from "./touristBooking";

const TITLE = "Night food walk";
const HOST_EMAIL = "milena@example.com";
const HOST_PHONE = "+381 60 111 2222";

const DURING = at("11:00"); // inside slot X
const AFTER = at("13:00"); // after slot X ended, before slot Y

async function setup(opts: { hostPhone?: string | null } = {}) {
  const host = await createHost({ email: HOST_EMAIL, name: "Milena", phone: opts.hostPhone });
  const program = await createProgram(host.id, { title: TITLE });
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

const reviewsOf = (bookingId: string) => prisma.review.findMany({ where: { bookingId }, orderBy: { author: "asc" } });

describe("getBookingForTourist: contact", () => {
  it("hides contact for a REQUESTED booking", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "REQUESTED" });
    const view = await getBookingForTourist(b.token, NOW);
    expect(view.status).toBe("REQUESTED");
    expect(view.contact).toBeNull();
  });

  it("shows the host phone and email for a CONFIRMED booking", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED", finalPriceEur: 40 });
    const view = await getBookingForTourist(b.token, NOW);
    expect(view.contact).toEqual({ hostPhone: HOST_PHONE, hostEmail: HOST_EMAIL });
  });

  it("returns a null hostPhone when the host has no phone", async () => {
    const { X } = await setup({ hostPhone: null });
    const b = await createBooking(X.id, { status: "CONFIRMED", finalPriceEur: 40 });
    const view = await getBookingForTourist(b.token, NOW);
    expect(view.contact).toEqual({ hostPhone: null, hostEmail: HOST_EMAIL });
  });

  it("hides contact and finalPriceEur for a CANCELLED booking", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CANCELLED", finalPriceEur: 40 });
    const view = await getBookingForTourist(b.token, NOW);
    expect(view.status).toBe("CANCELLED");
    expect(view.contact).toBeNull();
    expect(view.finalPriceEur).toBeNull();
  });

  it("hides contact for a COMPLETED booking", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED", finalPriceEur: 40 });
    const view = await getBookingForTourist(b.token, AFTER);
    expect(view.status).toBe("COMPLETED");
    expect(view.contact).toBeNull();
  });
});

describe("getBookingForTourist: status and details", () => {
  it.each([
    ["REQUESTED", DURING, "EXPIRED"],
    ["CONFIRMED", AFTER, "COMPLETED"],
  ] as const)("derives the effective status: stored %s at the given time is %s", async (stored, now, expected) => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: stored });
    expect((await getBookingForTourist(b.token, now)).status).toBe(expected);
  });

  it("shows the counter offer for a COUNTER_OFFERED booking", async () => {
    const { X, Y } = await setup();
    const b = await createBooking(X.id, { status: "COUNTER_OFFERED", counterSlotId: Y.id, counterPriceEur: 50 });
    const view = await getBookingForTourist(b.token, NOW);
    expect(view.counterOffer).toEqual({
      slot: { id: Y.id, startsAt: at("14:00").toISOString(), endsAt: at("16:00").toISOString() },
      priceEur: 50,
    });
  });

  it("keeps the meeting point back until the booking is CONFIRMED", async () => {
    const { X } = await setup();
    for (const status of ["EMAIL_PENDING", "REQUESTED", "COUNTER_OFFERED", "DECLINED", "CANCELLED"] as const) {
      const b = await createBooking(X.id, { status });
      expect((await getBookingForTourist(b.token, NOW)).program.meetingPoint).toBe("");
    }
  });

  it("fills program, slot, guests and finalPriceEur for a CONFIRMED booking", async () => {
    const { host, program, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED", guests: 3, finalPriceEur: 60 });
    const view = await getBookingForTourist(b.token, NOW);
    expect(view.id).toBe(b.id);
    expect(view.token).toBe(b.token);
    expect(view.program).toMatchObject({ id: program.id, title: TITLE, meetingPoint: "Liberty Square" });
    expect(view.host).toEqual({ id: host.id, name: "Milena", photoUrl: null });
    expect(view.slot).toEqual({
      id: X.id,
      startsAt: at("10:00").toISOString(),
      endsAt: at("12:00").toISOString(),
    });
    expect(view.guests).toBe(3);
    expect(view.finalPriceEur).toBe(60);
    expect(view.counterOffer).toBeNull();
  });

  it("throws NOT_FOUND for an unknown token", async () => {
    await setup();
    await expectBookingError(getBookingForTourist("no-such-token", NOW), "NOT_FOUND");
  });
});

describe("getBookingForTourist: canCancel", () => {
  it.each(["REQUESTED", "CONFIRMED"] as const)("is true for %s before the start", async (status) => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status });
    expect((await getBookingForTourist(b.token, NOW)).canCancel).toBe(true);
  });

  it("is true for COUNTER_OFFERED before the start", async () => {
    const { X, Y } = await setup();
    const b = await createBooking(X.id, { status: "COUNTER_OFFERED", counterSlotId: Y.id, counterPriceEur: 50 });
    expect((await getBookingForTourist(b.token, NOW)).canCancel).toBe(true);
  });

  it.each(["EMAIL_PENDING", "DECLINED", "CANCELLED"] as const)("is false for %s", async (status) => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status });
    expect((await getBookingForTourist(b.token, NOW)).canCancel).toBe(false);
  });

  it("is false for a CONFIRMED booking after the start", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    const view = await getBookingForTourist(b.token, DURING);
    expect(view.status).toBe("CONFIRMED");
    expect(view.canCancel).toBe(false);
  });
});

describe("getBookingForTourist: canReview and reviews", () => {
  it("canReview is true for COMPLETED without a tourist review", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    expect((await getBookingForTourist(b.token, AFTER)).canReview).toBe(true);
  });

  it("canReview is false after the tourist reviewed", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await prisma.review.create({ data: { bookingId: b.id, author: "TOURIST", rating: 5, text: "Great" } });
    expect((await getBookingForTourist(b.token, AFTER)).canReview).toBe(false);
  });

  it("canReview is false for CONFIRMED before the end", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    expect((await getBookingForTourist(b.token, DURING)).canReview).toBe(false);
  });

  it("returns both reviews when present and nulls when absent", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED", touristName: "Ana" });
    const none = await getBookingForTourist(b.token, AFTER);
    expect(none.reviews).toEqual({ tourist: null, host: null });

    const t = await prisma.review.create({ data: { bookingId: b.id, author: "TOURIST", rating: 5, text: "Great" } });
    const h = await prisma.review.create({ data: { bookingId: b.id, author: "HOST", rating: 4, text: "Nice guest" } });
    const both = await getBookingForTourist(b.token, AFTER);
    expect(both.reviews.tourist).toEqual({ id: t.id, author: "TOURIST", rating: 5, text: "Great", authorName: "Ana" });
    expect(both.reviews.host).toEqual({
      id: h.id,
      author: "HOST",
      rating: 4,
      text: "Nice guest",
      authorName: "Milena",
    });
  });
});

describe("addReview", () => {
  it("rejects a CONFIRMED booking before the end with BAD_STATE", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await expectBookingError(addReview({ token: b.token }, b.id, 5, "Great", DURING), "BAD_STATE");
    expect(await reviewsOf(b.id)).toHaveLength(0);
  });

  it("rejects a review text that is too long", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await expectBookingError(addReview({ token: b.token }, b.id, 5, "x".repeat(2001), AFTER), "INVALID_INPUT");
    expect(await reviewsOf(b.id)).toHaveLength(0);
  });

  it("lets the tourist and the host both review a COMPLETED booking", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await addReview({ token: b.token }, b.id, 5, "Great", AFTER);
    await addReview({ hostId: host.id }, b.id, 4, "Nice guest", AFTER);
    const rows = await reviewsOf(b.id);
    expect(rows.map((r) => [r.author, r.rating, r.text])).toEqual([
      ["HOST", 4, "Nice guest"],
      ["TOURIST", 5, "Great"],
    ]);
  });

  it("rejects the same author a second time with BAD_STATE", async () => {
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await addReview({ token: b.token }, b.id, 5, "Great", AFTER);
    await expectBookingError(addReview({ token: b.token }, b.id, 1, "Again", AFTER), "BAD_STATE");
    await addReview({ hostId: host.id }, b.id, 4, "Nice", AFTER);
    await expectBookingError(addReview({ hostId: host.id }, b.id, 1, "Again", AFTER), "BAD_STATE");
    expect(await reviewsOf(b.id)).toHaveLength(2);
  });

  it.each([
    ["REQUESTED", AFTER],
    ["DECLINED", AFTER],
    ["CANCELLED", AFTER],
    ["REQUESTED", DURING], // effective EXPIRED
  ] as const)("rejects a %s booking with BAD_STATE", async (status: BookingStatus, now: Date) => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status });
    await expectBookingError(addReview({ token: b.token }, b.id, 5, "x", now), "BAD_STATE");
    expect(await reviewsOf(b.id)).toHaveLength(0);
  });

  it.each([1, 5])("accepts rating %i", async (rating) => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await addReview({ token: b.token }, b.id, rating, "ok", AFTER);
    expect((await reviewsOf(b.id))[0].rating).toBe(rating);
  });

  it.each([0, 6, 4.5])("rejects rating %s with INVALID_INPUT", async (rating) => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await expectBookingError(addReview({ token: b.token }, b.id, rating, "x", AFTER), "INVALID_INPUT");
    expect(await reviewsOf(b.id)).toHaveLength(0);
  });

  it("accepts empty text and sends no mail", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await addReview({ token: b.token }, b.id, 3, "", AFTER);
    expect((await reviewsOf(b.id))[0].text).toBe("");
    expect(await prisma.devMail.count()).toBe(0);
  });

  it("rejects another host, an unknown token and another booking's token", async () => {
    const { X } = await setup();
    const other = await createHost({ email: "other@example.com" });
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    const b2 = await createBooking(X.id, { status: "CONFIRMED" });
    await expectBookingError(addReview({ hostId: other.id }, b.id, 5, "x", AFTER), "FORBIDDEN");
    await expectBookingError(addReview({ token: "no-such-token" }, b.id, 5, "x", AFTER), "NOT_FOUND");
    await expectBookingError(addReview({ token: b2.token }, b.id, 5, "x", AFTER), "FORBIDDEN");
    expect(await reviewsOf(b.id)).toHaveLength(0);
  });
});

describe("endSlotNow", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("completes a CONFIRMED booking so the tourist can review it", async () => {
    vi.stubEnv("DEV_TOOLS", "true");
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED", finalPriceEur: 40 });
    expect((await getBookingForTourist(b.token, NOW)).status).toBe("CONFIRMED");
    await endSlotNow(host.id, b.id, NOW);
    const view = await getBookingForTourist(b.token, NOW);
    expect(view.status).toBe("COMPLETED");
    expect(view.canReview).toBe(true);
    await addReview({ token: b.token }, b.id, 5, "Great", NOW);
    expect(await reviewsOf(b.id)).toHaveLength(1);
  });

  it("leaves another REQUESTED booking on the same slot REQUESTED", async () => {
    vi.stubEnv("DEV_TOOLS", "true");
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED", finalPriceEur: 40 });
    const pending = await createBooking(X.id, { status: "REQUESTED" });
    await endSlotNow(host.id, b.id, NOW);
    const view = await getBookingForTourist(pending.token, NOW);
    expect(view.status).toBe("REQUESTED");
    expect(view.slot).toEqual({ id: X.id, startsAt: at("10:00").toISOString(), endsAt: at("12:00").toISOString() });
  });

  it.each([undefined, "false"])("is FORBIDDEN and leaves the slots unchanged when DEV_TOOLS is %s", async (value) => {
    if (value === undefined) vi.stubEnv("DEV_TOOLS", undefined);
    else vi.stubEnv("DEV_TOOLS", value);
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    const slotCount = await prisma.slot.count();
    await expectBookingError(endSlotNow(host.id, b.id, NOW), "FORBIDDEN");
    const slot = await prisma.slot.findUniqueOrThrow({ where: { id: X.id } });
    expect(slot.startsAt).toEqual(X.startsAt);
    expect(slot.endsAt).toEqual(X.endsAt);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b.id } })).slotId).toBe(X.id);
    expect(await prisma.slot.count()).toBe(slotCount);
  });

  it("is FORBIDDEN for another host", async () => {
    vi.stubEnv("DEV_TOOLS", "true");
    const { X } = await setup();
    const other = await createHost({ email: "other@example.com" });
    const b = await createBooking(X.id, { status: "CONFIRMED" });
    await expectBookingError(endSlotNow(other.id, b.id, NOW), "FORBIDDEN");
  });

  it.each(["REQUESTED", "CANCELLED"] as const)("rejects a %s booking with BAD_STATE", async (status) => {
    vi.stubEnv("DEV_TOOLS", "true");
    const { host, X } = await setup();
    const b = await createBooking(X.id, { status });
    await expectBookingError(endSlotNow(host.id, b.id, NOW), "BAD_STATE");
  });
});
