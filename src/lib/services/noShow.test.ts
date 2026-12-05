import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { at, createBooking, createHost, createProgram, createSlot, NOW } from "@/test/fixtures";
import { BookingError } from "./bookingCore";
import { reportNoShow } from "./noShow";
import { getHostDashboard, getProgram } from "./queries";
import { addReview, getBookingForTourist } from "./touristBooking";

const BEFORE = at("09:00");
const DURING = at("11:00"); // slot X runs 10:00–12:00
const AFTER = at("13:00");

async function setup() {
  const host = await createHost({ email: "milena@example.com", name: "Milena" });
  const program = await createProgram(host.id, { title: "Night food walk" });
  const X = await createSlot(program.id, at("10:00"), at("12:00"));
  const b = await createBooking(X.id, { status: "CONFIRMED", finalPriceEur: 40, touristEmail: "guest@example.com" });
  return { host, program, X, b };
}

const code = (p: Promise<unknown>) => p.then(() => null, (e: unknown) => (e instanceof BookingError ? e.code : e));
const mailsTo = (to: string) => prisma.devMail.count({ where: { to } });

describe("reportNoShow", () => {
  it("lets the host report the guest once the tour has started, and mails the guest", async () => {
    const { host, b } = await setup();
    expect(await code(reportNoShow({ hostId: host.id }, b.id, BEFORE))).toBe("BAD_STATE");
    await reportNoShow({ hostId: host.id }, b.id, DURING);

    const view = await getBookingForTourist(b.token, AFTER);
    expect(view.noShow).toEqual({ guest: true, host: false });
    expect(await mailsTo("guest@example.com")).toBe(1);
    expect(await code(reportNoShow({ hostId: host.id }, b.id, AFTER))).toBe("BAD_STATE");
  });

  it("lets the guest report the host, which closes the guest's review and counts on the host page", async () => {
    const { host, program, b } = await setup();
    expect((await getBookingForTourist(b.token, AFTER)).canReportNoShow).toBe(true);
    await reportNoShow({ token: b.token }, b.id, AFTER);

    const view = await getBookingForTourist(b.token, AFTER);
    expect(view).toMatchObject({ noShow: { guest: false, host: true }, canReportNoShow: false, canReview: false });
    expect(await code(addReview({ token: b.token }, b.id, 1, "", AFTER))).toBe("BAD_STATE");
    expect(await mailsTo(host.email)).toBe(1);
    expect((await getProgram(program.id, BEFORE))?.host.noShows).toBe(1);
  });

  it("refuses other people's bookings, bookings that were never agreed, and a side that already reviewed", async () => {
    const { host, X, b } = await setup();
    const stranger = await createHost({ email: "other@example.com", name: "Other" });
    const requested = await createBooking(X.id, { status: "REQUESTED" });

    expect(await code(reportNoShow({ hostId: stranger.id }, b.id, AFTER))).toBe("FORBIDDEN");
    expect(await code(reportNoShow({ token: requested.token }, b.id, AFTER))).toBe("FORBIDDEN");
    expect(await code(reportNoShow({ token: "nope" }, b.id, AFTER))).toBe("NOT_FOUND");
    expect(await code(reportNoShow({ hostId: host.id }, requested.id, AFTER))).toBe("BAD_STATE");

    await addReview({ token: b.token }, b.id, 5, "Great", AFTER);
    expect(await code(reportNoShow({ token: b.token }, b.id, AFTER))).toBe("BAD_STATE");
  });
});

describe("getHostDashboard: no-shows", () => {
  it("lists started agreed tours as past, and shows on a new request how many tours that guest missed", async () => {
    const { host, program, b } = await setup();
    const later = await createSlot(program.id, at("18:00"), at("20:00"));
    const again = await createBooking(later.id, { status: "REQUESTED", touristEmail: "guest@example.com" });
    const other = await createBooking(later.id, { status: "REQUESTED", touristEmail: "new@example.com" });

    let d = await getHostDashboard(host.id, AFTER);
    expect(d.past).toMatchObject([{ id: b.id, finalPriceEur: 40, noShow: { guest: false, host: false }, canReportNoShow: true }]);
    expect(d.agreements).toEqual([]);

    await reportNoShow({ hostId: host.id }, b.id, AFTER);
    d = await getHostDashboard(host.id, AFTER);
    expect(d.past).toMatchObject([{ id: b.id, noShow: { guest: true, host: false }, canReportNoShow: false }]);
    expect(Object.fromEntries(d.requests.map((r) => [r.id, r.guestNoShows]))).toEqual({ [again.id]: 1, [other.id]: 0 });
    expect((await getHostDashboard(host.id, NOW)).past).toEqual([]);
  });
});
