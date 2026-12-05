import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import type { BookingSlot, HostDashboardView, HostRequestView, ProgramCardView, ProgramDetailView } from "@/lib/views";
import { at, createBooking, createHost, createProgram, createSlot, NOW } from "@/test/fixtures";
import { BookingError } from "./bookingCore";
import { getHostDashboard, getProgram, searchPrograms } from "./queries";

const ALL_PROGRAMS = { kind: "BOTH", tags: [] } satisfies Parameters<typeof searchPrograms>[0];
const EMPTY_HOST_PROFILE = {
  tagline: "",
  profile: [
    { question: "What do you love most about your town?", answer: "" },
    { question: "A place only locals know?", answer: "" },
    { question: "What will guests remember?", answer: "" },
  ],
  photos: [],
};

function slotView(slot: { id: string; startsAt: Date; endsAt: Date }): BookingSlot {
  return { id: slot.id, startsAt: slot.startsAt.toISOString(), endsAt: slot.endsAt.toISOString() };
}

describe("host profile views", () => {
  function createProgramWithHost() {
    return prisma.$transaction((tx) => tx.program.create({
      data: {
        host: { create: {
          email: "profile-views@example.com",
          name: "Profile Host",
          passwordHash: "test-hash",
          subscriptions: { create: {
            plan: "STANDARD", pricePaid: 5, startsAt: at("07:00"), endsAt: at("18:00"),
          } },
        } },
        location: { create: { slug: "novi-sad", name: "Novi Sad", kind: "CITY" } },
        title: "Market walk",
        description: "A walk through the market.",
        priceEur: 20,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 4,
        durationMinutes: 120,
        meetingPoint: "Liberty Square",
      },
    }));
  }

  it("maps an unanswered profile and empty gallery in both views", async () => {
    const program = await createProgramWithHost();
    expect(await getProgram(program.id, NOW)).toMatchObject({ host: EMPTY_HOST_PROFILE });
    expect(await getHostDashboard(program.hostId, NOW)).toMatchObject({ host: EMPTY_HOST_PROFILE });
    const host = await prisma.host.findUniqueOrThrow({ where: { id: program.hostId } });
    expect(host).toMatchObject({ answers: "[]" });
  });

  it("maps stored answers by question and gallery rows by order in both views", async () => {
    const { id, hostId } = await createProgramWithHost();
    const tagline = "See the town from the river.";
    const answers = ["The riverbanks.", "", "The market vendors."];
    const photos = ["/uploads/river.jpg", "/uploads/market.jpg"];
    await prisma.$transaction(async (tx) => {
      await tx.host.update({ where: { id: hostId }, data: { tagline, answers: JSON.stringify(answers) } });
      await tx.hostPhoto.createMany({ data: [
        { hostId, url: photos[1], order: 1 },
        { hostId, url: photos[0], order: 0 },
      ] });
    });

    const host = {
      tagline,
      profile: EMPTY_HOST_PROFILE.profile.map(({ question }, i) => ({ question, answer: answers[i] })),
      photos,
    };
    expect(await getProgram(id, NOW)).toMatchObject({ host });
    expect(await getHostDashboard(hostId, NOW)).toMatchObject({ host });
  });
});

describe("public program queries", () => {
  it("hides hosts at the exclusive end of their subscription and leaves views untouched", async () => {
    const host = await createHost({ active: false });
    const program = await createProgram(host.id);
    await createSlot(program.id, at("10:00"), at("12:00"));
    await prisma.$transaction((tx) =>
      tx.subscriptionPeriod.updateMany({ where: { hostId: host.id }, data: { endsAt: NOW } }),
    );

    expect(await searchPrograms({ ...ALL_PROGRAMS, tags: [] }, NOW)).toEqual({ featured: [], organic: [] });
    expect(await getProgram(program.id, NOW)).toBeNull();
    expect(await getProgram("unknown-program", NOW)).toBeNull();
    expect(await prisma.program.findUniqueOrThrow({ where: { id: program.id } })).toMatchObject({ views: 0 });
  });

  it("combines any-tag, kind and exact slug filters and retains active programs without availability", async () => {
    const host = await createHost();
    const city = await createProgram(host.id);
    const region = await createProgram(host.id);
    const other = await createProgram(host.id);
    const privateProgram = await createProgram(host.id, { groupType: "PRIVATE" });
    const occupied = await createSlot(privateProgram.id, at("10:00"), at("12:00"));
    await createBooking(occupied.id, { status: "CONFIRMED", guests: 1 });

    await prisma.$transaction(async (tx) => {
      await tx.subscriptionPeriod.updateMany({ where: { hostId: host.id }, data: { startsAt: NOW } });
      await tx.location.update({ where: { id: region.locationId }, data: { kind: "REGION", slug: "fruska-gora" } });
      await tx.program.update({ where: { id: city.id }, data: { tags: "history" } });
      await tx.program.update({ where: { id: region.id }, data: { tags: "nature" } });
      await tx.program.update({ where: { id: other.id }, data: { tags: " Nature, sport, " } });
    });

    const tags = ["history", "nature"] as const;
    const all = await searchPrograms({ kind: "BOTH", tags: [...tags] }, NOW);
    expect(all.organic.map(({ id }) => id).sort()).toEqual([city.id, region.id].sort());
    const matching = await searchPrograms({ kind: "REGION", locationSlug: "fruska-gora", tags: [...tags] }, NOW);
    expect(matching.organic.map(({ id }) => id)).toEqual([region.id]);
    const wrongKind = await searchPrograms({ kind: "CITY", locationSlug: "fruska-gora", tags: [...tags] }, NOW);
    expect(wrongKind.organic).toEqual([]);
    const partialSlug = await searchPrograms({ kind: "BOTH", locationSlug: "fruska", tags: [...tags] }, NOW);
    expect(partialSlug.organic).toEqual([]);
    const unfiltered = await searchPrograms({ ...ALL_PROGRAMS, tags: [] }, NOW);
    expect(unfiltered.organic.find(({ id }) => id === privateProgram.id)).toMatchObject({
      nextSlot: null, avgRating: null, reviewCount: 0,
    });
    expect(await getProgram(privateProgram.id, NOW)).toMatchObject({ nextSlot: null, slots: [], reviews: [] });
  });

  it("features at most two PRO programs using program-location verification and tourist ratings", async () => {
    const pro = await createHost();
    const standard = await createHost();
    const rated = await createProgram(pro.id);
    const verified = await createProgram(pro.id);
    const lowRated = await createProgram(pro.id);
    const standardProgram = await createProgram(standard.id);
    const old = await createSlot(rated.id, at("06:00"), at("07:00"));
    const lowRatedOld = await createSlot(lowRated.id, at("06:00"), at("07:00"));
    const booking = await createBooking(old.id, { status: "COMPLETED" });
    const hostOnlyBooking = await createBooking(lowRatedOld.id, { status: "COMPLETED" });

    await prisma.$transaction(async (tx) => {
      await tx.host.update({ where: { id: pro.id }, data: { plan: "PRO" } });
      await tx.hostLocation.create({ data: { hostId: pro.id, locationId: verified.locationId, verifiedSince: 2012 } });
      await tx.hostLocation.create({
        data: { hostId: standard.id, locationId: lowRated.locationId, verifiedSince: 2001 },
      });
      await tx.review.createMany({ data: [
        { bookingId: booking.id, author: "TOURIST", rating: 4 },
        { bookingId: hostOnlyBooking.id, author: "HOST", rating: 5 },
        { bookingId: hostOnlyBooking.id, author: "TOURIST", rating: 1 },
      ] });
    });

    const results = await searchPrograms({ ...ALL_PROGRAMS, tags: [] }, NOW);
    expect(results.featured.map(({ id, badges }) => [id, badges.featured])).toEqual([
      [rated.id, true], [verified.id, true],
    ]);
    // Verified (score 2) must outrank lowRated (score 1); without the verification bonus it would not be featured.
    expect(results.organic.map(({ id }) => id)).toEqual([lowRated.id, standardProgram.id]);
    expect(results.organic.map(({ badges }) => badges)).toEqual([
      { verifiedSince: null, licensedGuide: false, featured: false },
      { verifiedSince: null, licensedGuide: false, featured: false },
    ]);
    expect((await getProgram(rated.id, NOW))?.badges.featured).toBe(false);
  });

  it("filters by the Belgrade start day across midnight during daylight saving time", async () => {
    const host = await createHost();
    const eveningProgram = await createProgram(host.id);
    const overnightProgram = await createProgram(host.id);
    const evening = await createSlot(
      eveningProgram.id, new Date("2027-03-28T21:30:00Z"), new Date("2027-03-28T22:30:00Z"),
    );
    const overnight = await createSlot(
      overnightProgram.id, new Date("2027-03-28T22:30:00Z"), new Date("2027-03-28T23:30:00Z"),
    );

    await expect(searchPrograms({ ...ALL_PROGRAMS, date: "2027-03-28" }, NOW)).resolves.toMatchObject({
      featured: [], organic: [{ id: eveningProgram.id, nextSlot: slotView(evening) }],
    });
    await expect(searchPrograms({ ...ALL_PROGRAMS, date: "2027-03-29" }, NOW)).resolves.toMatchObject({
      featured: [], organic: [{ id: overnightProgram.id, nextSlot: slotView(overnight) }],
    });
  });

  it("matches a 23:30 winter slot on its Belgrade date and not on the next day", async () => {
    const host = await createHost();
    const program = await createProgram(host.id);
    const late = await createSlot(program.id, at("23:30", "2026-12-11"), at("23:59", "2026-12-11"));

    await expect(searchPrograms({ ...ALL_PROGRAMS, date: "2026-12-11" }, NOW)).resolves.toMatchObject({
      featured: [], organic: [{ id: program.id, nextSlot: slotView(late) }],
    });
    await expect(searchPrograms({ ...ALL_PROGRAMS, date: "2026-12-12" }, NOW)).resolves.toEqual({
      featured: [], organic: [],
    });
  });

  it("uses remaining capacity and picks the first slot matching both filters", async () => {
    const host = await createHost();
    const program = await createProgram(host.id);
    const split = await createProgram(host.id);
    const privateProgram = await createProgram(host.id, { groupType: "PRIVATE" });
    const day = "2026-12-11";

    const earlier = await createSlot(program.id, at("10:00"), at("11:00"));
    const eligible = await createSlot(program.id, at("14:00", day), at("15:00", day));
    await createSlot(program.id, at("16:00", day), at("17:00", day));
    const partial = await createSlot(split.id, at("10:00", day), at("11:00", day));
    const otherDay = await createSlot(split.id, at("10:00", "2026-12-12"), at("11:00", "2026-12-12"));
    const occupied = await createSlot(privateProgram.id, at("10:00", day), at("11:00", day));
    await createBooking(partial.id, { status: "CONFIRMED", guests: 2 });
    await createBooking(occupied.id, { status: "CONFIRMED", guests: 1 });

    const byGuests = await searchPrograms({ ...ALL_PROGRAMS, guests: 4 }, NOW);
    expect(byGuests.organic).toHaveLength(2);
    expect(byGuests.organic).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: program.id, nextSlot: { ...slotView(earlier), spotsLeft: 4 } }),
      expect.objectContaining({ id: split.id, nextSlot: { ...slotView(otherDay), spotsLeft: 4 } }),
    ]));

    const byDate = await searchPrograms({ ...ALL_PROGRAMS, date: day }, NOW);
    expect(byDate.organic).toHaveLength(2);
    expect(byDate.organic).toContainEqual(expect.objectContaining({
      id: split.id, nextSlot: { ...slotView(partial), spotsLeft: 2 },
    }));

    await expect(searchPrograms({ ...ALL_PROGRAMS, date: day, guests: 4 }, NOW)).resolves.toMatchObject({
      featured: [], organic: [{ id: program.id, nextSlot: { ...slotView(eligible), spotsLeft: 4 } }],
    });
    const unfiltered = await searchPrograms({ ...ALL_PROGRAMS, date: undefined, guests: undefined }, NOW);
    expect(unfiltered).toEqual(await searchPrograms(ALL_PROGRAMS, NOW));
    expect(unfiltered.organic).toContainEqual(expect.objectContaining({ id: privateProgram.id, nextSlot: null }));
  });

  it("returns no matches for a valid day whose slots have already started", async () => {
    const host = await createHost();
    const program = await createProgram(host.id);
    const day = "2026-12-09";
    await createSlot(program.id, at("10:00", day), at("11:00", day));

    await expect(searchPrograms({ ...ALL_PROGRAMS, date: day }, NOW)).resolves.toEqual({ featured: [], organic: [] });
  });

  it.each([
    { date: "" }, { date: "2026-2-03" }, { date: "2026-02-30" }, { guests: 0 }, { guests: -1 }, { guests: 1.5 },
  ])("rejects invalid search filters %j", async (filter) => {
    const result = searchPrograms({ ...ALL_PROGRAMS, ...filter }, NOW);
    await expect(result).rejects.toBeInstanceOf(BookingError);
    await expect(result).rejects.toMatchObject({
      code: "INVALID_INPUT", message: expect.any(String),
    });
  });

  it("maps the complete public views, shares sorted availability and increments each detail view atomically", async () => {
    const host = await createHost({ name: "Milena" });
    const program = await createProgram(host.id, { title: "Market walk" });
    const later = await createSlot(program.id, at("14:00"), at("16:00"));
    const partial = await createSlot(program.id, at("12:00"), at("14:00"));
    const full = await createSlot(program.id, at("10:00"), at("12:00"));
    const starting = await createSlot(program.id, NOW, at("10:00"));
    const past = await createSlot(program.id, at("06:00"), at("08:00"));
    await createBooking(full.id, { status: "CONFIRMED", guests: 3 });
    await createBooking(full.id, { status: "CONFIRMED", guests: 2 });
    await createBooking(partial.id, { status: "CONFIRMED", guests: 1 });
    await createBooking(partial.id, { status: "REQUESTED", guests: 4 });
    await createBooking(starting.id, { status: "COUNTER_OFFERED", counterSlotId: later.id, guests: 4 });
    const iva = await createBooking(past.id, { status: "COMPLETED", touristName: "Iva" });
    const jan = await createBooking(past.id, { status: "COMPLETED", touristName: "Jan" });
    const photoUrl = "/hosts/milena.jpg";
    const { location, first, second, older, newer } = await prisma.$transaction(async (tx) => {
      const location = await tx.location.findUniqueOrThrow({ where: { id: program.locationId } });
      await tx.host.update({ where: { id: host.id }, data: {
        photoUrl, bio: "Local guide", languages: " en, ,sr, hu, ", isFounder: true, licensedGuide: true,
      } });
      await tx.hostLocation.create({ data: { hostId: host.id, locationId: location.id, verifiedSince: 2010 } });
      await tx.program.update({ where: { id: program.id }, data: { tags: " food, ,unknown,nature, Food, history " } });
      const second = await tx.stop.create({ data: { programId: program.id, order: 2, name: "Market", lat: 45.2, lng: 19.8 } });
      const first = await tx.stop.create({ data: {
        programId: program.id, order: 1, name: "Square", lat: 45.3, lng: 19.9, note: "Meet by the statue",
      } });
      const older = await tx.review.create({ data: {
        bookingId: iva.id, author: "TOURIST", rating: 4, text: "Good walk", createdAt: at("07:00"),
      } });
      const newer = await tx.review.create({ data: {
        bookingId: jan.id, author: "TOURIST", rating: 5, text: "Great walk", createdAt: at("07:30"),
      } });
      await tx.review.create({ data: { bookingId: iva.id, author: "HOST", rating: 1 } });
      return { location, first, second, older, newer };
    });

    const card: ProgramCardView = {
      id: program.id,
      title: "Market walk",
      photoUrl,
      host: { id: host.id, name: "Milena", photoUrl },
      location: { id: location.id, slug: location.slug, name: "Novi Sad", kind: "CITY" },
      tags: ["food", "nature", "history"],
      priceEur: 20,
      priceMode: "PER_PERSON",
      groupType: "OPEN",
      maxGuests: 4,
      durationMinutes: 120,
      nextSlot: { ...slotView(partial), spotsLeft: 3 },
      badges: { verifiedSince: 2010, licensedGuide: true, featured: false },
      avgRating: 4.5,
      reviewCount: 2,
    };
    const detail: ProgramDetailView = {
      ...card,
      host: {
        ...card.host,
        bio: "Local guide", languages: ["en", "sr", "hu"], isFounder: true, licensedGuide: true, verifiedSince: 2010, noShows: 0,
        ...EMPTY_HOST_PROFILE, photos: [photoUrl],
      },
      description: "A test program.",
      meetingPoint: "Liberty Square",
      stops: [
        { id: first.id, order: 1, name: "Square", lat: 45.3, lng: 19.9, note: "Meet by the statue" },
        { id: second.id, order: 2, name: "Market", lat: 45.2, lng: 19.8, note: null },
      ],
      reviews: [
        { id: newer.id, author: "TOURIST", rating: 5, text: "Great walk", authorName: "Jan" },
        { id: older.id, author: "TOURIST", rating: 4, text: "Good walk", authorName: "Iva" },
      ],
      slots: [{ ...slotView(partial), spotsLeft: 3 }, { ...slotView(later), spotsLeft: 4 }],
    };

    expect(await searchPrograms({ ...ALL_PROGRAMS, tags: [] }, NOW)).toEqual({ featured: [], organic: [card] });
    expect(await prisma.program.findUniqueOrThrow({ where: { id: program.id } })).toMatchObject({ views: 0 });
    expect(await getProgram(program.id, NOW)).toEqual(detail);
    expect(await prisma.program.findUniqueOrThrow({ where: { id: program.id } })).toMatchObject({ views: 1 });
    expect(await Promise.all([getProgram(program.id, NOW), getProgram(program.id, NOW)])).toEqual([detail, detail]);
    expect(await prisma.program.findUniqueOrThrow({ where: { id: program.id } })).toMatchObject({ views: 3 });
  });
});

describe("getHostDashboard", () => {
  it("maps the dashboard, scopes it to the host and shows contact on upcoming agreements", async () => {
    const host = await createHost({ name: "Milena" });
    const other = await createHost();
    const program = await createProgram(host.id, { title: "Market walk" });
    const otherProgram = await createProgram(other.id);
    const later = await createSlot(program.id, at("14:00"), at("16:00"));
    const first = await createSlot(program.id, at("10:00"), at("12:00"));
    const starting = await createSlot(program.id, NOW, at("10:00"));
    const past = await createSlot(program.id, at("06:00"), NOW);
    const otherSlot = await createSlot(otherProgram.id, at("09:00"), at("10:00"));
    const counterTotal = await createBooking(later.id, { status: "CONFIRMED", guests: 1, counterPriceEur: 29 });
    const storedTotal = await createBooking(first.id, {
      status: "CONFIRMED", guests: 1, finalPriceEur: 27, counterPriceEur: 26, touristPhone: "+381 60 222 3333",
    });
    const defaultTotal = await createBooking(later.id, { status: "CONFIRMED", guests: 2 });
    const requested = await createBooking(first.id);
    const startedNow = await createBooking(starting.id, { status: "CONFIRMED" });
    const ended = await createBooking(past.id, { status: "CONFIRMED" });
    await createBooking(first.id, { status: "EMAIL_PENDING" });
    await createBooking(first.id, { status: "CANCELLED" });
    await createBooking(otherSlot.id, { status: "CONFIRMED" });
    await createBooking(otherSlot.id);

    const currentEnd = at("18:00");
    const photoUrl = "/hosts/milena.jpg";
    const { location, secondLocation } = await prisma.$transaction(async (tx) => {
      await tx.host.update({ where: { id: host.id }, data: { photoUrl, licensedGuide: true } });
      await tx.program.update({ where: { id: program.id }, data: { views: 12 } });
      await tx.booking.update({ where: { id: requested.id }, data: { message: "Do you have a morning spot?" } });
      await tx.subscriptionPeriod.updateMany({ where: { hostId: host.id }, data: { endsAt: currentEnd } });
      const location = await tx.location.findUniqueOrThrow({ where: { id: program.locationId } });
      const secondLocation = await tx.location.findUniqueOrThrow({ where: { id: otherProgram.locationId } });
      await tx.hostLocation.createMany({ data: [
        { id: "main-host-link", hostId: host.id, locationId: location.id, verifiedSince: 2010 },
        { id: "second-host-link", hostId: host.id, locationId: secondLocation.id },
        { hostId: other.id, locationId: location.id, verifiedSince: 2020 },
      ] });
      await tx.verification.createMany({ data: [
        { id: "ver-1", hostId: host.id, locationId: location.id, status: "APPROVED", createdAt: at("06:00") },
        { id: "ver-2", hostId: host.id, locationId: location.id, status: "PENDING", createdAt: at("07:00") },
        { id: "ver-3", hostId: host.id, locationId: location.id, status: "REJECTED", createdAt: at("07:00") },
        { hostId: other.id, locationId: location.id, status: "APPROVED", createdAt: NOW },
      ] });
      return { location, secondLocation };
    });

    const programSummary = { id: program.id, title: "Market walk" };
    const locationSummary = { id: location.id, slug: location.slug, name: "Novi Sad", kind: "CITY" } as const;
    const agreements = [
      { booking: storedTotal, slot: first, total: 27 },
      ...[
        { booking: counterTotal, slot: later, total: 29 },
        { booking: defaultTotal, slot: later, total: 40 },
      ].sort((a, b) => a.booking.id.localeCompare(b.booking.id)),
    ];
    const expected: HostDashboardView = {
      host: {
        id: host.id, name: "Milena", photoUrl, email: host.email, plan: "STANDARD", isFounder: false, licensedGuide: true,
        ...EMPTY_HOST_PROFILE, photos: [photoUrl],
      },
      subscription: { plan: "STANDARD", active: true, monthlyPrice: 5, currentPeriodEndsAt: currentEnd.toISOString(), isFounder: false },
      limits: { programs: { used: 1, max: 3 }, locations: { used: 2, max: 1 } },
      requests: [{
        id: requested.id, status: "REQUESTED", program: programSummary, slot: slotView(first),
        guests: 2, message: "Do you have a morning spot?", touristName: requested.touristName,
        createdAt: requested.createdAt.toISOString(), counterOffer: null, guestNoShows: 0,
      }],
      agreements: agreements.map(({ booking, slot, total }) => ({
        id: booking.id, status: "CONFIRMED", program: programSummary, slot: slotView(slot), guests: booking.guests,
        touristName: booking.touristName, touristEmail: booking.touristEmail, touristPhone: booking.touristPhone,
        finalPriceEur: total,
      })),
      // Agreed tours that have started, newest first: a no-show can be reported on them.
      past: [{ booking: startedNow, slot: starting }, { booking: ended, slot: past }].map(({ booking, slot }) => ({
        id: booking.id, program: programSummary, slot: slotView(slot), guests: booking.guests, touristName: booking.touristName,
        finalPriceEur: 40, noShow: { guest: false, host: false }, canReportNoShow: true,
      })),
      programs: [{
        ...programSummary, location: locationSummary, priceEur: 20, views: 12,
        upcomingSlots: [{ ...slotView(first), spotsLeft: 3 }, { ...slotView(later), spotsLeft: 1 }],
      }],
      locations: [
        { location: locationSummary, verifiedSince: 2010, verification: "REJECTED" },
        { location: { ...locationSummary, id: secondLocation.id, slug: secondLocation.slug }, verifiedSince: null, verification: null },
      ],
    };

    expect(await getHostDashboard(host.id, NOW)).toEqual(expected);
  });

  it("derives expiry from the offered slot or original slot for price-only offers without persisting it", async () => {
    const host = await createHost();
    const program = await createProgram(host.id);
    const past = await createSlot(program.id, at("06:00"), NOW);
    const future = await createSlot(program.id, at("10:00"), at("12:00"));
    const pastRequest = await createBooking(past.id);
    const counterToFuture = await createBooking(past.id, { status: "COUNTER_OFFERED", counterSlotId: future.id });
    const counterToPast = await createBooking(future.id, { status: "COUNTER_OFFERED", counterSlotId: past.id });
    const pastPriceOnly = await createBooking(past.id, { status: "COUNTER_OFFERED", counterPriceEur: 31 });
    const futurePriceOnly = await createBooking(future.id, { status: "COUNTER_OFFERED", counterPriceEur: 34 });

    const summary = { id: program.id, title: program.title };
    const expected: HostRequestView[] = [
      {
        id: counterToFuture.id, status: "COUNTER_OFFERED", program: summary, slot: slotView(past),
        guests: 2, message: "", touristName: counterToFuture.touristName, createdAt: counterToFuture.createdAt.toISOString(),
        counterOffer: { slot: slotView(future), priceEur: null }, guestNoShows: 0,
      },
      {
        id: futurePriceOnly.id, status: "COUNTER_OFFERED", program: summary, slot: slotView(future),
        guests: 2, message: "", touristName: futurePriceOnly.touristName, createdAt: futurePriceOnly.createdAt.toISOString(),
        counterOffer: { slot: null, priceEur: 34 }, guestNoShows: 0,
      },
    ];
    const { requests } = await getHostDashboard(host.id, NOW);
    expect(requests).toHaveLength(expected.length);
    expect(requests).toEqual(expect.arrayContaining(expected));
    const expired = await prisma.booking.findMany({
      where: { id: { in: [pastRequest.id, counterToPast.id, pastPriceOnly.id] } },
      select: { id: true, status: true },
    });
    expect(new Map(expired.map(({ id, status }) => [id, status]))).toEqual(new Map([
      [pastRequest.id, "REQUESTED"], [counterToPast.id, "COUNTER_OFFERED"], [pastPriceOnly.id, "COUNTER_OFFERED"],
    ]));
  });

  it("uses the full pricing history and leaves management slots available outside current subscription coverage", async () => {
    const host = await createHost();
    const program = await createProgram(host.id, { groupType: "PRIVATE" });
    const closed = at("12:00");
    const open = await createSlot(program.id, at("13:00"), at("14:00"));
    const occupied = await createSlot(program.id, at("14:00"), at("15:00"));
    await createBooking(occupied.id, { status: "CONFIRMED", guests: 1 });
    await prisma.$transaction(async (tx) => {
      await tx.host.update({ where: { id: host.id }, data: { isFounder: true, plan: "PRO", createdAt: at("08:00", "2026-03-01") } });
      await tx.subscriptionPeriod.deleteMany({ where: { hostId: host.id } });
      await tx.subscriptionPeriod.createMany({ data: [
        { hostId: host.id, plan: "STANDARD", startsAt: at("08:00", "2026-03-01"), endsAt: at("08:00", "2026-04-01"), pricePaid: 0, isFounder: true },
        { hostId: host.id, plan: "STANDARD", startsAt: NOW, endsAt: closed, pricePaid: 5 },
        { hostId: host.id, plan: "PRO", startsAt: at("09:00"), endsAt: at("11:00"), pricePaid: 9 },
        { hostId: host.id, plan: "PRO", startsAt: at("14:00"), endsAt: at("16:00"), pricePaid: 9 },
      ] });
    });

    const atStart = await getHostDashboard(host.id, NOW);
    expect(atStart.subscription).toEqual({ plan: "PRO", active: true, monthlyPrice: 9, currentPeriodEndsAt: closed.toISOString(), isFounder: true });
    expect(atStart.limits).toEqual({ programs: { used: 1, max: null }, locations: { used: 0, max: 3 } });
    expect((await getHostDashboard(host.id, at("10:00"))).subscription.currentPeriodEndsAt).toBe(closed.toISOString());
    const atEnd = await getHostDashboard(host.id, closed);
    expect(atEnd.subscription).toMatchObject({ active: false, currentPeriodEndsAt: null });
    expect(atEnd.programs[0].upcomingSlots).toEqual([{ ...slotView(open), spotsLeft: 4 }]);
  });

  it("shows what the next payment costs, so a founder in the free trial sees the post-trial price", async () => {
    const host = await createHost();
    const signup = new Date(NOW.getTime() - 10 * 86_400_000);
    const trialEnd = new Date(signup.getTime() + 90 * 86_400_000);
    await prisma.$transaction(async (tx) => {
      await tx.host.update({ where: { id: host.id }, data: { isFounder: true, plan: "STANDARD", createdAt: signup } });
      await tx.subscriptionPeriod.deleteMany({ where: { hostId: host.id } });
      await tx.subscriptionPeriod.create({
        data: { hostId: host.id, plan: "STANDARD", startsAt: signup, endsAt: trialEnd, pricePaid: 0, isFounder: true },
      });
    });

    const dashboard = await getHostDashboard(host.id, NOW);
    expect(dashboard.subscription).toMatchObject({ active: true, monthlyPrice: 3, currentPeriodEndsAt: trialEnd.toISOString() });
  });

  it("throws a typed NOT_FOUND error for an unknown host", async () => {
    const result = getHostDashboard("unknown-host", NOW);
    await expect(result).rejects.toBeInstanceOf(BookingError);
    await expect(result).rejects.toMatchObject({ code: "NOT_FOUND", message: "Host not found" });
  });
});
