import { describe, expect, it } from "vitest";
import {
  getMockBooking,
  getMockProgram,
  mockBookings,
  mockHostDashboard,
  mockHosts,
  mockStandardHostDashboard,
  mockPrograms,
  mockSearchResult,
  rankMockCards,
  searchMockPrograms,
} from "@/lib/mock";
import { BookingError } from "@/lib/services/bookingCore";
import type { BookingStatus, SlotView, Tag } from "@/lib/views";

describe("view fixtures", () => {
  it("shares host profile fields between program details and dashboards", () => {
    for (const { host, programs } of [mockHostDashboard, mockStandardHostDashboard]) {
      const detail = getMockProgram(programs[0].id);
      expect(host.tagline).toEqual(expect.any(String));
      expect(host.profile).toHaveLength(3);
      expect(host.photos).toEqual(expect.any(Array));
      expect(detail?.host).toMatchObject({ tagline: host.tagline, profile: host.profile, photos: host.photos });
    }
    expect(mockHostDashboard.host.photos.length).toBeGreaterThan(0);
  });

  it("keeps each host photoUrl equal to the first gallery photo", () => {
    const { featured, organic } = mockSearchResult;
    const hosts: { photoUrl: string | null; photos: string[] }[] = [mockHostDashboard.host, mockStandardHostDashboard.host];
    for (const card of [...featured, ...organic]) {
      const detail = getMockProgram(card.id);
      if (detail) hosts.push(detail.host);
    }
    for (const host of hosts) expect(host.photoUrl).toBe(host.photos[0] ?? null);
  });

  it("links search cards to details and keeps featured and organic separate", () => {
    const { featured, organic } = mockSearchResult;
    expect(featured).toHaveLength(2);
    expect(organic.length).toBeGreaterThan(0);
    const organicIds = new Set(organic.map(({ id }) => id));

    for (const card of [...featured, ...organic]) {
      const detail = getMockProgram(card.id);
      expect(detail?.id).toBe(card.id);
      expect(card.nextSlot).toEqual(detail?.slots[0] ?? null);
    }
    for (const card of featured) {
      expect(organicIds.has(card.id)).toBe(false);
      expect(card.badges.featured).toBe(true);
      expect(mockHosts.find((host) => host.id === card.host.id)?.plan).toBe("PRO");
    }
    expect(organic.some((card) => card.badges.verifiedSince === null)).toBe(true);
  });

  it("shows host contact only on confirmed bookings", () => {
    expect(mockBookings.map(({ status }) => status)).toContain("CONFIRMED");

    for (const booking of mockBookings) {
      if (booking.status === "CONFIRMED") {
        expect(booking.contact).not.toBeNull();
        expect(booking.contact?.hostEmail).toBeTruthy();
      } else {
        expect(booking.contact).toBeNull();
      }
    }
  });

  it("keeps remaining spots within the corresponding program capacity", () => {
    function expectCapacity(slot: SlotView, maxGuests: number) {
      expect(slot.spotsLeft).toBeGreaterThanOrEqual(0);
      expect(slot.spotsLeft).toBeLessThanOrEqual(maxGuests);
    }

    for (const card of [...mockSearchResult.featured, ...mockSearchResult.organic]) {
      if (card.nextSlot) expectCapacity(card.nextSlot, card.maxGuests);
    }
    for (const program of mockPrograms) {
      if (program.nextSlot) expectCapacity(program.nextSlot, program.maxGuests);
      for (const slot of program.slots) expectCapacity(slot, program.maxGuests);
    }
    for (const program of [...mockHostDashboard.programs, ...mockStandardHostDashboard.programs]) {
      const detail = getMockProgram(program.id);
      if (!detail) throw new Error(`Missing program detail for ${program.id}`);
      for (const slot of program.upcomingSlots) expectCapacity(slot, detail.maxGuests);
    }
  });

  it("covers every effective status and exposes the appropriate booking fields", () => {
    const statuses: BookingStatus[] = [
      "EMAIL_PENDING", "REQUESTED", "COUNTER_OFFERED", "CONFIRMED",
      "COMPLETED", "DECLINED", "CANCELLED", "EXPIRED",
    ];
    expect(new Set(mockBookings.map(({ status }) => status))).toEqual(new Set(statuses));

    const requested = getMockBooking("demo-requested");
    expect(requested?.touristPhone).toBeTruthy();
    expect(requested?.contact).toBeNull();
    expect(getMockBooking("demo-counter-offered")?.hostReply).toBeTruthy();
    expect(getMockBooking("demo-declined")?.hostReply).toBeTruthy();
    expect(getMockBooking("demo-completed")?.canReview).toBe(true);
    expect(getMockBooking("demo-completed-reviewed")?.reviews.tourist).toBeTruthy();

    for (const booking of mockBookings) {
      const { status } = booking;
      expect(booking.finalPriceEur !== null).toBe(status === "CONFIRMED" || status === "COMPLETED");
      expect(booking.counterOffer !== null).toBe(status === "COUNTER_OFFERED");
      expect(booking.canReview).toBe(status === "COMPLETED" && booking.reviews.tourist === null);
      expect(booking.canCancel).toBe(
        status === "REQUESTED" || status === "COUNTER_OFFERED" || status === "CONFIRMED",
      );
    }
  });

  it("sorts detail stops and slots and includes only slots with remaining capacity", () => {
    for (const program of mockPrograms) {
      const orders = program.stops.map(({ order }) => order);
      const starts = program.slots.map(({ startsAt }) => startsAt);
      expect(orders).toEqual([...orders].sort((a, b) => a - b));
      expect(starts).toEqual([...starts].sort());
      for (const slot of program.slots) expect(slot.spotsLeft).toBeGreaterThan(0);
    }
  });

  it("returns null for an unknown program ID or booking token", () => {
    expect(getMockProgram("unknown-program")).toBeNull();
    expect(getMockBooking("unknown-token")).toBeNull();
  });

  it("filters by kind, location, and any matching tag", async () => {
    await expect(searchMockPrograms({ kind: "BOTH", tags: [] })).resolves.toEqual(
      mockSearchResult,
    );
    await expect(
      searchMockPrograms({ kind: "CITY", locationSlug: "novi-sad", tags: ["history", "sport"] }),
    ).resolves.toMatchObject({ featured: [{ id: "novi-sad-danube-walk" }], organic: [] });
    await expect(
      searchMockPrograms({ kind: "REGION", locationSlug: "novi-sad", tags: [] }),
    ).resolves.toEqual({ featured: [], organic: [] });
  });

  it("uses the first Danube walk slot matching the date and party size", async () => {
    const filter = { kind: "CITY", locationSlug: "novi-sad", tags: ["history"] } satisfies Parameters<typeof searchMockPrograms>[0];
    const first = { id: "city-dec-08", spotsLeft: 1 };
    const later = { id: "city-dec-10", spotsLeft: 6 };
    const walk = { id: "novi-sad-danube-walk" };
    const empty = { featured: [], organic: [] };

    await expect(searchMockPrograms({ ...filter, date: "2026-12-08" })).resolves.toMatchObject({
      featured: [{ ...walk, nextSlot: first }], organic: [],
    });
    await expect(searchMockPrograms({ ...filter, date: "2026-12-07" })).resolves.toEqual(empty);
    await expect(searchMockPrograms({ ...filter, guests: 6 })).resolves.toMatchObject({
      featured: [{ ...walk, nextSlot: later }], organic: [],
    });
    await expect(searchMockPrograms({ ...filter, guests: 7 })).resolves.toEqual(empty);
    await expect(searchMockPrograms({ ...filter, date: "2026-12-08", guests: 6 })).resolves.toEqual(empty);
    await expect(searchMockPrograms({ ...filter, date: "2026-12-10", guests: 6 })).resolves.toMatchObject({
      featured: [{ ...walk, nextSlot: later }], organic: [],
    });

    await expect(searchMockPrograms({ kind: "BOTH", tags: [], date: undefined, guests: undefined })).resolves.toEqual(
      mockSearchResult,
    );
    expect(mockSearchResult.featured).toContainEqual(expect.objectContaining({
      ...walk, nextSlot: expect.objectContaining(first),
    }));
    expect(getMockProgram(walk.id)?.slots[0]).toMatchObject(first);
  });

  it.each([
    { date: "" }, { date: "2026-2-03" }, { date: "2026-02-30" }, { guests: 0 }, { guests: -1 }, { guests: 1.5 },
  ])("rejects invalid mock search filters %j", async (filter) => {
    const result = searchMockPrograms({ kind: "BOTH", tags: [], ...filter });
    await expect(result).rejects.toBeInstanceOf(BookingError);
    await expect(result).rejects.toMatchObject({
      code: "INVALID_INPUT", message: expect.any(String),
    });
  });

  it("promotes a matching Pro program without changing fixture badges", async () => {
    const program = getMockProgram("novi-sad-music-walk");
    const baselineCard = mockSearchResult.organic.find((card) => card.id === program?.id);
    expect(baselineCard?.badges.featured).toBe(false);

    const { featured, organic } = await searchMockPrograms({ kind: "BOTH", tags: ["art-music"] });
    expect(featured).toMatchObject([{ id: "novi-sad-music-walk", badges: { featured: true } }]);
    expect(organic).toEqual([]);
    expect(featured[0]).not.toBe(baselineCard);
    expect(featured[0].badges).not.toBe(program?.badges);
    expect(program?.badges.featured).toBe(false);
    expect(baselineCard?.badges.featured).toBe(false);
    await expect(searchMockPrograms({ kind: "BOTH", tags: [] })).resolves.toEqual(mockSearchResult);
  });

  it("ranks by tag matches, verification, and rating, keeping input order for ties", async () => {
    const result = await searchMockPrograms({
      kind: "BOTH",
      tags: ["history", "nature", "wine", "nightlife", "art-music", "food"],
    });

    expect(result.featured.map(({ id }) => id)).toEqual([
      "novi-sad-danube-walk",
      "fruska-gora-village-walk",
    ]);
    // Music walk and monastery walk both score 8; input order decides, as in rankPrograms (PR #4).
    expect(result.organic.map(({ id }) => id)).toEqual([
      "novi-sad-music-walk",
      "krusedol-monastery-walk",
      "novi-sad-market-walk",
    ]);
    expect(result.organic.every(({ badges }) => !badges.featured)).toBe(true);
  });

  it("breaks score ties by input order, not by ID", () => {
    const [a, b] = [getMockProgram("krusedol-monastery-walk"), getMockProgram("novi-sad-music-walk")];
    if (!a || !b) throw new Error("missing fixtures");
    const tags: Tag[] = ["history", "nature", "nightlife", "art-music"];
    expect(rankMockCards([a, b], tags).featured.map(({ id }) => id)).toEqual([a.id, b.id]);
    expect(rankMockCards([b, a], tags).featured.map(({ id }) => id)).toEqual([b.id, a.id]);
  });

  it("counts repeated tags once and never lists a program twice", () => {
    const market = getMockProgram("novi-sad-market-walk");
    if (!market) throw new Error("missing fixture");
    const repeated = { ...market, tags: ["food", "food", "food"] as Tag[], avgRating: 0.5 };
    const other = { ...market, id: "other-food-walk", tags: ["food"] as Tag[], avgRating: 1 };
    // repeated: 3*1 + 0.5 = 3.5 < other: 3*1 + 1 = 4 (would be 9.5 if repeats counted)
    const { featured, organic } = rankMockCards([repeated, other, repeated], ["food"]);
    expect(featured).toEqual([]);
    expect(organic.map(({ id }) => id)).toEqual(["other-food-walk", market.id]);
  });

  it("keeps contact for a confirmed booking whose host has no phone", () => {
    const booking = getMockBooking("demo-confirmed-no-phone");
    expect(booking?.status).toBe("CONFIRMED");
    expect(booking?.contact).toEqual({ hostPhone: null, hostEmail: expect.any(String) });
  });

  it("keeps the search output that the mirrored ranking produced", async () => {
    const ids = (r: { featured: { id: string }[]; organic: { id: string }[] }) => ({
      featured: r.featured.map(({ id }) => id),
      organic: r.organic.map(({ id }) => id),
    });
    expect(ids(mockSearchResult)).toEqual({
      featured: ["novi-sad-danube-walk", "fruska-gora-village-walk"],
      organic: ["novi-sad-music-walk", "krusedol-monastery-walk", "novi-sad-market-walk"],
    });
    expect(ids(await searchMockPrograms({ kind: "CITY", tags: ["food", "nightlife"] }))).toEqual({
      featured: ["novi-sad-music-walk"],
      organic: ["novi-sad-market-walk"],
    });
    expect(ids(await searchMockPrograms({ kind: "REGION", tags: [] }))).toEqual({
      featured: ["fruska-gora-village-walk", "krusedol-monastery-walk"],
      organic: [],
    });
  });
});
