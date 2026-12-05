// T16 security review: the Review Focus cases not yet covered by bookings/bookingRequest/touristBooking tests.
// Covered elsewhere: open-program overbooking, foreign booking, sequential repeats, past slot / expired subscription.
// Bad file upload is Filip's T14 (submitVerification).
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { createBooking, createHost, createProgram, createSlot, at, NOW } from "@/test/fixtures";
import { BookingError, cancel, confirmEmail, hostRespond } from "./bookings";

const HOST_EMAIL = "milena@example.com";

async function setup(opts: { groupType?: "PRIVATE" | "OPEN"; maxGuests?: number } = {}) {
  const host = await createHost({ email: HOST_EMAIL, name: "Milena" });
  const program = await createProgram(host.id, {
    title: "Night food walk",
    groupType: opts.groupType ?? "OPEN",
    maxGuests: opts.maxGuests ?? 4,
  });
  const X = await createSlot(program.id, at("10:00"), at("12:00"));
  return { host, program, X };
}

/** Runs two calls at the same time, as a double click or two hosts racing would. */
async function race(a: () => Promise<unknown>, b: () => Promise<unknown>) {
  const results = await Promise.allSettled([a(), b()]);
  const fulfilled = results.filter((r) => r.status === "fulfilled");
  const rejected = results
    .filter((r): r is PromiseRejectedResult => r.status === "rejected")
    .map((r) => r.reason as unknown);
  return { fulfilled, rejected };
}

function expectOneBookingError(rejected: unknown[], code: BookingError["code"]) {
  expect(rejected).toHaveLength(1);
  expect(rejected[0]).toBeInstanceOf(BookingError);
  expect((rejected[0] as BookingError).code).toBe(code);
}

const statusOf = async (id: string) => (await prisma.booking.findUniqueOrThrow({ where: { id } })).status;
const allMails = () => prisma.devMail.findMany({ orderBy: { createdAt: "asc" } });

describe("overbooking", () => {
  it("confirms exactly one of two concurrent accepts on a private slot; the other request ends DECLINED", async () => {
    const { host, X } = await setup({ groupType: "PRIVATE" });
    const a = await createBooking(X.id, { guests: 2, touristEmail: "a@example.com" });
    const b = await createBooking(X.id, { guests: 2, touristEmail: "b@example.com" });

    const { fulfilled, rejected } = await race(
      () => hostRespond(host.id, a.id, { kind: "ACCEPT" }, NOW),
      () => hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW),
    );

    expect(fulfilled).toHaveLength(1);
    expectOneBookingError(rejected, "BAD_STATE");
    expect(await prisma.booking.count({ where: { slotId: X.id, status: "CONFIRMED" } })).toBe(1);
    expect(await prisma.booking.count({ where: { slotId: X.id, status: "DECLINED" } })).toBe(1);
    const subjects = (await allMails()).map((m) => m.subject).sort();
    expect(subjects).toEqual([
      "This time slot is no longer available – Night food walk",
      "Your booking is confirmed – Night food walk",
    ]);
  });
});

describe("double click", () => {
  it("applies two concurrent accepts of the same request once, with one mail", async () => {
    const { host, X } = await setup({ maxGuests: 4 });
    const b = await createBooking(X.id, { guests: 2 });

    const { fulfilled, rejected } = await race(
      () => hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW),
      () => hostRespond(host.id, b.id, { kind: "ACCEPT" }, NOW),
    );

    expect(fulfilled).toHaveLength(1);
    expectOneBookingError(rejected, "BAD_STATE");
    expect(await statusOf(b.id)).toBe("CONFIRMED");
    expect(await allMails()).toHaveLength(1);
  });

  it("applies two concurrent e-mail confirmations once: both succeed, the host gets one mail", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "EMAIL_PENDING" });

    const { fulfilled, rejected } = await race(
      () => confirmEmail(b.token, NOW),
      () => confirmEmail(b.token, NOW),
    );

    expect(rejected).toEqual([]);
    expect(fulfilled).toHaveLength(2);
    expect(await statusOf(b.id)).toBe("REQUESTED");
    expect(await allMails()).toEqual([expect.objectContaining({ to: HOST_EMAIL })]);
  });

  it("applies two concurrent tourist cancels once, with one mail to the host", async () => {
    const { X } = await setup();
    const b = await createBooking(X.id, { status: "CONFIRMED" });

    const { fulfilled, rejected } = await race(
      () => cancel({ token: b.token }, b.id, NOW),
      () => cancel({ token: b.token }, b.id, NOW),
    );

    expect(fulfilled).toHaveLength(1);
    expectOneBookingError(rejected, "BAD_STATE");
    expect(await statusOf(b.id)).toBe("CANCELLED");
    expect(await allMails()).toEqual([expect.objectContaining({ to: HOST_EMAIL })]);
  });
});
