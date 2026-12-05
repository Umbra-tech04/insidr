import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { adminBookings, adminHosts, recentDecisions } from "@/lib/ui/adminData";
import { at, createBooking, createHost, createProgram, createSlot, NOW } from "./fixtures";

describe("adminData", () => {
  it("lists hosts with areas, language names, verified state and plan end", async () => {
    const eva = await createHost({ name: "Eva" });
    await createHost({ name: "Old", active: false });
    const { locationId } = await createProgram(eva.id);
    await prisma.$transaction([
      prisma.host.update({ where: { id: eva.id }, data: { languages: "hu, en,xx" } }),
      prisma.hostLocation.create({ data: { hostId: eva.id, locationId } }),
      prisma.verification.create({ data: { hostId: eva.id, locationId, status: "APPROVED" } }),
    ]);

    const hosts = await adminHosts(NOW);
    expect(hosts.find((h) => h.name === "Eva")).toMatchObject({
      areas: ["Novi Sad"],
      languages: ["Hungarian", "English", "xx"],
      verified: true,
      active: true,
    });
    expect(hosts.find((h) => h.name === "Old")).toMatchObject({ areas: [], languages: [], verified: false, active: false });
  });

  it("shows bookings with the status as of now, a counter offer judged by its own time", async () => {
    const host = await createHost({ name: "Eva" });
    const program = await createProgram(host.id, { title: "Kuglof" });
    const past = await createSlot(program.id, at("10:00", "2026-12-01"), at("12:00", "2026-12-01"));
    const later = await createSlot(program.id, at("10:00", "2026-12-20"), at("12:00", "2026-12-20"));
    await createBooking(past.id, { status: "CONFIRMED", guests: 3 });
    await createBooking(past.id, { status: "COUNTER_OFFERED", counterSlotId: later.id });
    await createBooking(later.id, { status: "REQUESTED" });

    const rows = await adminBookings(NOW);
    // Newest tour first; the two on 1 Dec share a time, so their order is not checked.
    expect(rows[0]).toMatchObject({ status: "REQUESTED", program: "Kuglof", host: "Eva", guests: 2 });
    expect(rows.slice(1).map((r) => r.status).sort()).toEqual(["COMPLETED", "COUNTER_OFFERED"]);
    expect(Object.keys(rows[0]).sort()).toEqual(["guests", "host", "id", "program", "startsAt", "status"]);
  });

  it("lists only decided verifications, newest first, with who decided", async () => {
    const host = await createHost({ name: "Eva" });
    const { locationId } = await createProgram(host.id);
    await prisma.verification.createMany({
      data: [
        { hostId: host.id, locationId, status: "APPROVED", decidedBy: "AI", aiConfidence: 0.93, createdAt: at("09:00", "2026-12-01") },
        { hostId: host.id, locationId, status: "REJECTED", decidedBy: "ADMIN", createdAt: at("09:00", "2026-12-02") },
        { hostId: host.id, locationId, status: "PENDING" },
      ],
    });

    expect((await recentDecisions()).map((d) => [d.approved, d.byAi, d.aiConfidence])).toEqual([
      [false, false, null],
      [true, true, 0.93],
    ]);
  });
});
