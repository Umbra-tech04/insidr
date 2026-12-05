import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { effectiveStatus, type BookingStatus } from "@/lib/domain/bookingStatus";
import { canConfirm, type GroupType } from "@/lib/domain/capacity";
import { PLAN_LIMITS, type Plan } from "@/lib/domain/plans";
import { isActive, monthlyPrice, type Period } from "@/lib/domain/pricing";
import { buildProfile, hostPhotos, parseStoredAnswers } from "@/lib/domain/profile";
import { rankPrograms } from "@/lib/domain/ranking";
import { matchesSlotFilter, slotFilterError, type SlotFilter } from "@/lib/domain/searchFilter";
import { isBookable, type Interval } from "@/lib/domain/slots";
import type {
  BookingSlot,
  HostAgreementView,
  HostDashboardView,
  HostPastView,
  HostRequestView,
  LocationView,
  ProgramCardView,
  ProgramDetailView,
  ReviewView,
  SlotView,
  Tag,
  VerificationStatus,
} from "@/lib/views";
import { BookingError, totalPrice, TX_OPTIONS, type Tx } from "./bookingCore";
import { canReportNoShow } from "./noShow";
import { nextPeriodStart } from "./subscription";

function futureSlots(now: Date) {
  return {
    where: { startsAt: { gt: now } },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    include: { bookings: { where: { status: "CONFIRMED" }, select: { guests: true } } },
  } satisfies Prisma.SlotFindManyArgs;
}

function publicProgramInclude(now: Date) {
  return {
    host: { include: { subscriptions: true, locations: true } },
    location: true,
    slots: futureSlots(now),
  } satisfies Prisma.ProgramInclude;
}

type PublicProgram = Prisma.ProgramGetPayload<{ include: ReturnType<typeof publicProgramInclude> }>;
type SlotWithConfirmedBookings = Interval & { id: string; bookings: { guests: number }[] };

function splitCommaSeparated(value: string): string[] {
  return value.split(",").map((part) => part.trim()).filter(Boolean);
}

function subscriptionPeriods(rows: (Omit<Period, "plan"> & { plan: string })[]): Period[] {
  return rows.map((row) => ({ ...row, plan: row.plan as Plan }));
}

/** Remaining capacity, gated by the shared capacity rule (canConfirm) so search never offers what booking rejects. */
function spotsLeft(program: { groupType: string; maxGuests: number }, confirmed: { guests: number }[]): number {
  const p = { groupType: program.groupType as GroupType, maxGuests: program.maxGuests };
  const confirmedGuests = confirmed.reduce((guests, booking) => guests + booking.guests, 0);
  const candidate = p.groupType === "PRIVATE" ? p.maxGuests : Math.max(0, p.maxGuests - confirmedGuests);
  return candidate > 0 && canConfirm(p, confirmedGuests, confirmed.length, candidate) ? candidate : 0;
}

function bookingSlotView(slot: Interval & { id: string }): BookingSlot {
  return { id: slot.id, startsAt: slot.startsAt.toISOString(), endsAt: slot.endsAt.toISOString() };
}

function availableSlotViews(
  program: { groupType: string; maxGuests: number; slots: SlotWithConfirmedBookings[] },
  now: Date,
): SlotView[] {
  // Public callers check the subscription before mapping. Dashboard slots are management options.
  return program.slots.flatMap((slot) => {
    if (!isBookable(slot, true, now)) return [];
    const remaining = spotsLeft(program, slot.bookings);
    return remaining > 0 ? [{ ...bookingSlotView(slot), spotsLeft: remaining }] : [];
  });
}

function locationView(location: Omit<LocationView, "kind"> & { kind: string }): LocationView {
  const { id, slug, name, kind } = location;
  return { id, slug, name, kind: kind as LocationView["kind"] };
}

async function touristReviewsByProgram(tx: Tx, programIds: string[]): Promise<Map<string, ReviewView[]>> {
  const grouped = new Map<string, ReviewView[]>();
  if (programIds.length === 0) return grouped;

  const reviews = await tx.review.findMany({
    where: { author: "TOURIST", booking: { slot: { programId: { in: programIds } } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      rating: true,
      text: true,
      booking: { select: { touristName: true, slot: { select: { programId: true } } } },
    },
  });

  for (const { id, rating, text, booking } of reviews) {
    const { programId } = booking.slot;
    const programReviews = grouped.get(programId) ?? [];
    programReviews.push({ id, author: "TOURIST", rating, text, authorName: booking.touristName });
    grouped.set(programId, programReviews);
  }
  return grouped;
}

/** The slugs of the categories that exist: a stored tag without a category is not shown. */
async function knownTags(tx: Tx): Promise<Set<string>> {
  return new Set((await tx.category.findMany({ select: { slug: true } })).map((c) => c.slug));
}

function programCard(program: PublicProgram, slots: SlotView[], reviews: ReviewView[], known: Set<string>): ProgramCardView {
  const { host } = program;
  const verifiedSince = host.locations.find(({ locationId }) => locationId === program.locationId)?.verifiedSince ?? null;
  return {
    id: program.id,
    title: program.title,
    photoUrl: host.photoUrl,
    host: { id: host.id, name: host.name, photoUrl: host.photoUrl },
    location: locationView(program.location),
    tags: splitCommaSeparated(program.tags).filter((tag) => known.has(tag)),
    priceEur: program.priceEur,
    priceMode: program.priceMode as ProgramCardView["priceMode"],
    groupType: program.groupType as ProgramCardView["groupType"],
    maxGuests: program.maxGuests,
    durationMinutes: program.durationMinutes,
    nextSlot: slots[0] ?? null,
    badges: { verifiedSince, licensedGuide: host.licensedGuide, featured: false },
    avgRating: reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : null,
    reviewCount: reviews.length,
  };
}

export async function searchPrograms(
  f: { kind: "CITY" | "REGION" | "BOTH"; locationSlug?: string; tags: Tag[] } & SlotFilter,
  now: Date = new Date(),
): Promise<{ featured: ProgramCardView[]; organic: ProgramCardView[] }> {
  const error = slotFilterError(f);
  if (error !== null) throw new BookingError("INVALID_INPUT", error);
  const hasSlotFilter = f.date !== undefined || f.guests !== undefined;

  return prisma.$transaction(async (tx) => {
    const programs = await tx.program.findMany({
      where: { location: { kind: f.kind === "BOTH" ? undefined : f.kind, slug: f.locationSlug } },
      orderBy: { id: "asc" },
      include: publicProgramInclude(now),
    });
    const active = programs.filter(({ host }) => isActive(subscriptionPeriods(host.subscriptions), now));
    const qualifying = active.flatMap((program) => {
      const available = availableSlotViews(program, now);
      const slots = hasSlotFilter ? available.filter((slot) => matchesSlotFilter(slot, f)) : available;
      return hasSlotFilter && slots.length === 0 ? [] : [{ program, slots }];
    });
    const reviews = await touristReviewsByProgram(tx, qualifying.map(({ program }) => program.id));
    const known = await knownTags(tx);
    const cards = new Map<string, ProgramCardView>();
    const candidates = qualifying.map(({ program, slots }) => {
      const card = programCard(program, slots, reviews.get(program.id) ?? [], known);
      cards.set(card.id, card);
      return {
        id: card.id,
        tags: card.tags,
        plan: program.host.plan as Plan,
        verified: card.badges.verifiedSince !== null,
        avgRating: card.avgRating,
      };
    });
    const ranked = rankPrograms(candidates, f.tags);
    // Ranking returns only IDs from the candidates that supplied these cards.
    return {
      featured: ranked.featured.map(({ id }) => {
        const card = cards.get(id)!;
        return { ...card, badges: { ...card.badges, featured: true } };
      }),
      organic: ranked.organic.map(({ id }) => cards.get(id)!),
    };
  }, TX_OPTIONS);
}

export async function getProgram(id: string, now: Date = new Date()): Promise<ProgramDetailView | null> {
  return prisma.$transaction(async (tx) => {
    const include = publicProgramInclude(now);
    const program = await tx.program.findUnique({
      where: { id },
      include: {
        ...include,
        host: { include: {
          ...include.host.include,
          photos: { orderBy: { order: "asc" }, select: { url: true } },
        } },
        stops: { orderBy: [{ order: "asc" }, { id: "asc" }] },
      },
    });
    if (!program || !isActive(subscriptionPeriods(program.host.subscriptions), now)) return null;

    const slots = availableSlotViews(program, now);
    const reviews = (await touristReviewsByProgram(tx, [id])).get(id) ?? [];
    const card = programCard(program, slots, reviews, await knownTags(tx));
    await tx.program.update({ where: { id }, data: { views: { increment: 1 } } });

    return {
      ...card,
      host: {
        ...card.host,
        bio: program.host.bio,
        languages: splitCommaSeparated(program.host.languages),
        isFounder: program.host.isFounder,
        licensedGuide: card.badges.licensedGuide,
        verifiedSince: card.badges.verifiedSince,
        noShows: await tx.booking.count({ where: { hostNoShowAt: { not: null }, slot: { program: { hostId: program.hostId } } } }),
        tagline: program.host.tagline,
        profile: buildProfile(parseStoredAnswers(program.host.answers)),
        photos: hostPhotos(program.host.photos, program.host.photoUrl),
      },
      description: program.description,
      meetingPoint: program.meetingPoint,
      stops: program.stops.map(({ id, order, name, lat, lng, note }) => ({ id, order, name, lat, lng, note: note || null })),
      reviews,
      slots,
    };
  }, TX_OPTIONS);
}

const bookingSlotFields = { id: true, startsAt: true, endsAt: true } as const;
/** How far back the host's list of past agreed tours goes. */
const PAST_DAYS = 30;

async function dashboardBookings(
  tx: Tx,
  hostId: string,
  now: Date,
): Promise<{ requests: HostRequestView[]; agreements: HostAgreementView[]; past: HostPastView[] }> {
  const bookings = await tx.booking.findMany({
    where: {
      slot: { program: { hostId } },
      OR: [
        { status: { in: ["REQUESTED", "COUNTER_OFFERED"] } },
        // Agreed tours of the last 30 days that have started: the "past" list, where a no-show can be reported.
        { status: "CONFIRMED", slot: { startsAt: { gt: new Date(now.getTime() - PAST_DAYS * 86_400_000) } } },
      ],
    },
    orderBy: [{ slot: { startsAt: "asc" } }, { id: "asc" }],
    select: {
      id: true,
      status: true,
      guests: true,
      message: true,
      createdAt: true,
      touristName: true,
      touristEmail: true,
      touristPhone: true,
      finalPriceEur: true,
      counterPriceEur: true,
      guestNoShowAt: true,
      hostNoShowAt: true,
      reviews: { where: { author: "HOST" }, select: { id: true } },
      counterSlot: { select: bookingSlotFields },
      slot: {
        select: { ...bookingSlotFields, program: { select: { id: true, title: true, priceEur: true, priceMode: true } } },
      },
    },
  });

  // How many agreed tours each requesting guest missed, with any host.
  const requestEmails = bookings.filter((b) => b.status !== "CONFIRMED").map((b) => b.touristEmail);
  const missed = new Map(
    requestEmails.length === 0
      ? []
      : (
          await tx.booking.groupBy({
            by: ["touristEmail"],
            where: { touristEmail: { in: requestEmails }, guestNoShowAt: { not: null } },
            _count: true,
          })
        ).map((g) => [g.touristEmail, g._count] as const),
  );

  const requests: HostRequestView[] = [];
  const agreements: HostAgreementView[] = [];
  const past: HostPastView[] = [];
  for (const booking of bookings) {
    const { id, slot, counterSlot, guests, touristName } = booking;
    const relevantSlot = booking.status === "COUNTER_OFFERED" ? counterSlot ?? slot : slot;
    const status = effectiveStatus(booking.status as BookingStatus, relevantSlot, now);
    const program = { id: slot.program.id, title: slot.program.title };
    if (status === "REQUESTED" || status === "COUNTER_OFFERED") {
      requests.push({
        id,
        status,
        program,
        slot: bookingSlotView(slot),
        guests,
        message: booking.message,
        touristName,
        createdAt: booking.createdAt.toISOString(),
        counterOffer: status === "COUNTER_OFFERED"
          ? { slot: counterSlot ? bookingSlotView(counterSlot) : null, priceEur: booking.counterPriceEur }
          : null,
        guestNoShows: missed.get(booking.touristEmail) ?? 0,
      });
    } else if (booking.status === "CONFIRMED" && now >= slot.startsAt) {
      past.push({
        id,
        program,
        slot: bookingSlotView(slot),
        guests,
        touristName,
        finalPriceEur: booking.finalPriceEur ?? booking.counterPriceEur ?? totalPrice(slot.program, guests),
        noShow: { guest: booking.guestNoShowAt !== null, host: booking.hostNoShowAt !== null },
        canReportNoShow: canReportNoShow(booking, "HOST", booking.reviews.length > 0, now),
      });
    } else if (status === "CONFIRMED") {
      agreements.push({
        id,
        status,
        program,
        slot: bookingSlotView(slot),
        guests,
        touristName,
        touristEmail: booking.touristEmail,
        touristPhone: booking.touristPhone,
        finalPriceEur: booking.finalPriceEur ?? booking.counterPriceEur ?? totalPrice(slot.program, guests),
      });
    }
  }
  return { requests, agreements, past: past.reverse() };
}

export async function getHostDashboard(hostId: string, now: Date = new Date()): Promise<HostDashboardView> {
  return prisma.$transaction(async (tx) => {
    const host = await tx.host.findUnique({
      where: { id: hostId },
      select: {
        id: true,
        name: true,
        photoUrl: true,
        tagline: true,
        answers: true,
        photos: { orderBy: { order: "asc" }, select: { url: true } },
        email: true,
        plan: true,
        isFounder: true,
        licensedGuide: true,
        createdAt: true,
        subscriptions: true,
        programs: { orderBy: { id: "asc" }, include: { location: true, slots: futureSlots(now) } },
        locations: { orderBy: { id: "asc" }, include: { location: true } },
        verifications: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          select: { locationId: true, status: true },
        },
      },
    });
    if (!host) throw new BookingError("NOT_FOUND", "Host not found");

    const { id, name, photoUrl, email, isFounder, licensedGuide } = host;
    const plan = host.plan as Plan;
    const limits = PLAN_LIMITS[plan];
    const periods = subscriptionPeriods(host.subscriptions);
    let currentPeriodEnd: Date | null = null;
    for (const { startsAt, endsAt } of periods) {
      if (startsAt <= now && now < endsAt && (currentPeriodEnd === null || endsAt > currentPeriodEnd)) {
        currentPeriodEnd = endsAt;
      }
    }

    const latestVerification = new Map<string, VerificationStatus>();
    for (const { locationId, status } of host.verifications) {
      if (!latestVerification.has(locationId)) latestVerification.set(locationId, status as VerificationStatus);
    }

    return {
      host: {
        id, name, photoUrl, email, plan, isFounder, licensedGuide,
        tagline: host.tagline,
        profile: buildProfile(parseStoredAnswers(host.answers)),
        photos: hostPhotos(host.photos, photoUrl),
      },
      subscription: {
        plan,
        active: isActive(periods, now),
        // Price of the next payment, priced at the start of the period it would buy (same rule as simulatePayment).
        monthlyPrice: monthlyPrice(periods, plan, isFounder, host.createdAt, nextPeriodStart(periods, now)),
        currentPeriodEndsAt: currentPeriodEnd?.toISOString() ?? null,
        isFounder,
      },
      limits: {
        programs: { used: host.programs.length, max: limits.programs === Infinity ? null : limits.programs },
        locations: { used: host.locations.length, max: limits.locations === Infinity ? null : limits.locations },
      },
      ...(await dashboardBookings(tx, hostId, now)),
      programs: host.programs.map((program) => ({
        id: program.id,
        title: program.title,
        location: locationView(program.location),
        priceEur: program.priceEur,
        views: program.views,
        upcomingSlots: availableSlotViews(program, now),
      })),
      locations: host.locations.map(({ location, verifiedSince }) => ({
        location: locationView(location),
        verifiedSince,
        verification: latestVerification.get(location.id) ?? null,
      })),
    };
  }, TX_OPTIONS);
}
