import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import type { BookingStatus } from "@/lib/domain/bookingStatus";
import type { GroupType } from "@/lib/domain/capacity";
import { at, createBooking, createHost, createProgram, createSlot, NOW } from "@/test/fixtures";
import { BookingError, when } from "./bookingCore";
import * as requests from "./bookingRequest";

const TITLE = "Night food walk";
const HOST_EMAIL = "milena@example.com";

// Accessed through the namespace so a missing export fails at call time, not at import time.
const createRequest = (...args: Parameters<typeof import("./bookingRequest").createRequest>) =>
  (requests as typeof import("./bookingRequest")).createRequest(...args);
const confirmEmail = (...args: Parameters<typeof import("./bookingRequest").confirmEmail>) =>
  (requests as typeof import("./bookingRequest")).confirmEmail(...args);

async function setup(
  opts: { groupType?: GroupType; maxGuests?: number; hostActive?: boolean } = {},
) {
  const host = await createHost({ email: HOST_EMAIL, name: "Milena", active: opts.hostActive });
  const program = await createProgram(host.id, {
    title: TITLE,
    groupType: opts.groupType ?? "OPEN",
    maxGuests: opts.maxGuests ?? 4,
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

const input = (slotId: string, over: Partial<Parameters<typeof createRequest>[0]> = {}) => ({
  slotId,
  touristName: "Ana Guest",
  touristEmail: "ana@example.com",
  guests: 2,
  message: "We love street food.",
  ...over,
});

const booking = (id: string) => prisma.booking.findUniqueOrThrow({ where: { id } });
const allMails = () => prisma.devMail.findMany({ orderBy: { createdAt: "asc" } });

async function expectRejectedWithoutTrace(
  promise: Promise<unknown>,
  code: BookingError["code"],
  bookingsBefore = 0,
) {
  await expectBookingError(promise, code);
  expect(await prisma.booking.count()).toBe(bookingsBefore);
  expect(await allMails()).toHaveLength(0);
}

describe("createRequest", () => {
  it.each([
    { touristName: "x".repeat(101) },
    { touristEmail: `${"x".repeat(250)}@example.com` },
    { touristPhone: "1".repeat(31) },
    { message: "x".repeat(3001) },
  ])("rejects text that is too long and stores nothing: %j", async (over) => {
    const { X } = await setup();
    await expectBookingError(createRequest(input(X.id, over), NOW), "INVALID_INPUT");
    expect(await prisma.booking.count()).toBe(0);
  });

  it("accepts text right at the limits", async () => {
    const { X } = await setup();
    const over = { touristName: "x".repeat(100), touristPhone: "1".repeat(30), message: "x".repeat(3000) };
    await createRequest(input(X.id, over), NOW);
    expect(await prisma.booking.count()).toBe(1);
  });

  it("creates an EMAIL_PENDING booking and returns its token", async () => {
    const { X } = await setup();
    const { token } = await createRequest(input(X.id), NOW);
    const b = await prisma.booking.findUniqueOrThrow({ where: { token } });
    expect(b).toMatchObject({
      slotId: X.id,
      status: "EMAIL_PENDING",
      emailVerified: false,
      touristName: "Ana Guest",
      touristEmail: "ana@example.com",
      guests: 2,
      message: "We love street food.",
    });
  });

  it("mails the tourist a confirmation link", async () => {
    const { X } = await setup();
    const { token } = await createRequest(input(X.id), NOW);
    const mails = await allMails();
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({
      to: "ana@example.com",
      subject: `Confirm your booking request – ${TITLE}`,
      link: `/b/${token}/confirm`,
    });
  });

  it("stores no phone when none is given", async () => {
    const { X } = await setup();
    const { token } = await createRequest(input(X.id), NOW);
    expect((await prisma.booking.findUniqueOrThrow({ where: { token } })).touristPhone).toBeNull();
  });

  it("generates a distinct url-safe token per request", async () => {
    const { X } = await setup();
    const a = await createRequest(input(X.id), NOW);
    const b = await createRequest(input(X.id, { touristEmail: "b@example.com" }), NOW);
    expect(a.token).not.toBe(b.token);
    expect(a.token).toMatch(/^[A-Za-z0-9_-]{43,}$/);
    expect(b.token).toMatch(/^[A-Za-z0-9_-]{43,}$/);
  });

  it("rejects 0 guests with INVALID_INPUT", async () => {
    const { X } = await setup();
    await expectRejectedWithoutTrace(createRequest(input(X.id, { guests: 0 }), NOW), "INVALID_INPUT");
  });

  it("rejects more guests than the open program maximum with INVALID_INPUT", async () => {
    const { X } = await setup({ maxGuests: 4 });
    await expectRejectedWithoutTrace(createRequest(input(X.id, { guests: 5 }), NOW), "INVALID_INPUT");
  });

  it("rejects an open request that exceeds the remaining room with FULL", async () => {
    const { X } = await setup({ maxGuests: 4 });
    await createBooking(X.id, { status: "CONFIRMED", guests: 3 });
    await expectRejectedWithoutTrace(createRequest(input(X.id, { guests: 2 }), NOW), "FULL", 1);
  });

  it("accepts an open request that fits the remaining room", async () => {
    const { X } = await setup({ maxGuests: 4 });
    await createBooking(X.id, { status: "CONFIRMED", guests: 3 });
    const { token } = await createRequest(input(X.id, { guests: 1 }), NOW);
    expect((await booking((await prisma.booking.findUniqueOrThrow({ where: { token } })).id)).status).toBe(
      "EMAIL_PENDING",
    );
  });

  it("lets pending requests ignore capacity: REQUESTED bookings take no room", async () => {
    const { X } = await setup({ maxGuests: 4 });
    await createBooking(X.id, { status: "REQUESTED", guests: 3 });
    await createBooking(X.id, { status: "REQUESTED", guests: 3 });
    const { token } = await createRequest(input(X.id, { guests: 3 }), NOW);
    expect(await prisma.booking.findUnique({ where: { token } })).not.toBeNull();
  });

  it("rejects more guests than the private program maximum with INVALID_INPUT", async () => {
    const { X } = await setup({ groupType: "PRIVATE", maxGuests: 4 });
    await expectRejectedWithoutTrace(createRequest(input(X.id, { guests: 5 }), NOW), "INVALID_INPUT");
  });

  it("rejects a private slot that already has a CONFIRMED booking with FULL", async () => {
    const { X } = await setup({ groupType: "PRIVATE" });
    await createBooking(X.id, { status: "CONFIRMED", guests: 1 });
    await expectRejectedWithoutTrace(createRequest(input(X.id, { guests: 1 }), NOW), "FULL", 1);
  });

  it("rejects a past slot with NOT_BOOKABLE", async () => {
    const { X } = await setup();
    await expectRejectedWithoutTrace(createRequest(input(X.id), at("13:00")), "NOT_BOOKABLE");
  });

  it("rejects a request made exactly at the slot start with NOT_BOOKABLE", async () => {
    const { X } = await setup();
    await expectRejectedWithoutTrace(createRequest(input(X.id), X.startsAt), "NOT_BOOKABLE");
  });

  it("rejects a host with an expired subscription with NOT_BOOKABLE", async () => {
    const { X } = await setup({ hostActive: false });
    await expectRejectedWithoutTrace(createRequest(input(X.id), NOW), "NOT_BOOKABLE");
  });

  it("rejects an unknown slot with NOT_FOUND", async () => {
    await setup();
    await expectRejectedWithoutTrace(createRequest(input("no-such-slot"), NOW), "NOT_FOUND");
  });

  it.each([
    ["an empty name", { touristName: "   " }],
    ["an invalid e-mail", { touristEmail: "not-an-email" }],
  ])("rejects %s with INVALID_INPUT", async (_label, over) => {
    const { X } = await setup();
    await expectRejectedWithoutTrace(createRequest(input(X.id, over), NOW), "INVALID_INPUT");
  });

  it.each(["milena@example.com", "  MILENA@Example.COM  "])(
    "rejects the program's own host booking with %j without a booking or mail",
    async (touristEmail) => {
      const { X } = await setup();
      const request = createRequest(input(X.id, { touristEmail }), NOW);
      await expect(request).rejects.toMatchObject({ code: "INVALID_INPUT", message: "You cannot book your own tour." });
      await expectRejectedWithoutTrace(request, "INVALID_INPUT");
    },
  );

  it("lets another host book the program", async () => {
    const { X } = await setup();
    await createHost({ email: "stevan@example.com", name: "Stevan" });
    const { token } = await createRequest(input(X.id, { touristEmail: "stevan@example.com" }), NOW);
    expect(await prisma.booking.findUniqueOrThrow({ where: { token } })).toMatchObject({
      status: "EMAIL_PENDING",
      touristEmail: "stevan@example.com",
    });
  });

  it("creates both bookings when the same e-mail requests the same slot twice", async () => {
    const { X } = await setup();
    await createRequest(input(X.id), NOW);
    await createRequest(input(X.id), NOW);
    expect(await prisma.booking.count({ where: { slotId: X.id, touristEmail: "ana@example.com" } })).toBe(2);
  });
});

describe("confirmEmail", () => {
  const pending = async (status: BookingStatus = "EMAIL_PENDING") => {
    const s = await setup();
    const b = await createBooking(s.X.id, { status, touristEmail: "ana@example.com" });
    return { ...s, b };
  };

  it("moves EMAIL_PENDING to REQUESTED and marks the e-mail verified", async () => {
    const { b } = await pending();
    await confirmEmail(b.token, NOW);
    expect(await booking(b.id)).toMatchObject({ status: "REQUESTED", emailVerified: true });
  });

  it("mails only the host about the new request", async () => {
    const { b, X } = await pending();
    await confirmEmail(b.token, NOW);
    const mails = await allMails();
    expect(mails).toHaveLength(1);
    expect(mails[0]).toMatchObject({
      to: HOST_EMAIL,
      subject: `New booking request – ${TITLE}, ${when(X.startsAt)}`,
      link: "/host",
    });
    expect(mails.some((m) => m.to === "ana@example.com")).toBe(false);
  });

  it("does nothing on a second call", async () => {
    const { b } = await pending();
    await confirmEmail(b.token, NOW);
    await confirmEmail(b.token, NOW);
    expect((await booking(b.id)).status).toBe("REQUESTED");
    expect(await allMails()).toHaveLength(1);
  });

  it.each<BookingStatus>(["REQUESTED", "COUNTER_OFFERED", "CONFIRMED"])(
    "is a no-op for a stored %s booking",
    async (status) => {
      const { b } = await pending(status);
      await confirmEmail(b.token, NOW);
      expect((await booking(b.id)).status).toBe(status);
      expect(await allMails()).toHaveLength(0);
    },
  );

  it("is a no-op for a CONFIRMED booking whose slot has ended (COMPLETED)", async () => {
    const { b } = await pending("CONFIRMED");
    await confirmEmail(b.token, at("13:00"));
    expect((await booking(b.id)).status).toBe("CONFIRMED");
    expect(await allMails()).toHaveLength(0);
  });

  it.each<BookingStatus>(["DECLINED", "CANCELLED", "EXPIRED"])(
    "rejects a stored %s booking with BAD_STATE",
    async (status) => {
      const { b } = await pending(status);
      await expectBookingError(confirmEmail(b.token, NOW), "BAD_STATE");
      expect((await booking(b.id)).status).toBe(status);
      expect(await allMails()).toHaveLength(0);
    },
  );

  it("rejects an EMAIL_PENDING booking after the slot start with BAD_STATE", async () => {
    const { b } = await pending();
    await expectBookingError(confirmEmail(b.token, at("10:30")), "BAD_STATE");
    expect(await booking(b.id)).toMatchObject({ status: "EMAIL_PENDING", emailVerified: false });
    expect(await allMails()).toHaveLength(0);
  });

  it("rejects an unknown token with NOT_FOUND", async () => {
    await expectBookingError(confirmEmail("unknown-token", NOW), "NOT_FOUND");
  });
});
