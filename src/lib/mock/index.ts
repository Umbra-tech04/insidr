import type {
  BookingView,
  HostDashboardView,
  HostProfileView,
  LocationView,
  Plan,
  ProgramCardView,
  ProgramDetailView,
  SlotView,
  Tag,
} from "@/lib/views";
import { buildProfile } from "@/lib/domain/profile";
import { rankPrograms, type RankInput } from "@/lib/domain/ranking";
import { matchesSlotFilter, slotFilterError, type SlotFilter } from "@/lib/domain/searchFilter";
import { BookingError } from "@/lib/services/bookingCore";

// Availability and booking flags are a snapshot as of 2026-12-06.
// Host.photoUrl always equals the first gallery photo, as updateHostProfile keeps it.
const milenaPhotos = [
  "https://picsum.photos/seed/insidr-milena-river/960/640",
  "https://picsum.photos/seed/insidr-milena-city/960/640",
];
const jelenaPhotos = ["https://picsum.photos/seed/insidr-jelena-village/960/640"];
const host = { id: "milena", name: "Milena Jovanović", photoUrl: milenaPhotos[0] };
const milenaProfile: HostProfileView = {
  tagline: "From quiet Danube paths to lively Novi Sad streets.",
  profile: buildProfile([
    "The city wakes up slowly along the Danube.",
    "The quiet paths below Petrovaradin Fortress.",
    "The view across the river from the fortress walls.",
  ]),
  photos: milenaPhotos,
};
const hostProfile = {
  ...host,
  ...milenaProfile,
  bio: "I grew up in Novi Sad and guide walks through the city and its nearby villages.",
  languages: ["English", "Serbian"],
  isFounder: true,
  licensedGuide: true,
};
const hostEmail = "milena@example.com";

const regionalHost = { id: "jelena", name: "Jelena Marković", photoUrl: jelenaPhotos[0] };
const regionalProfile = {
  ...regionalHost,
  bio: "My family grows grapes near Irig, and I lead walks through the villages of Fruška Gora.",
  languages: ["English", "Serbian"],
  isFounder: true,
  licensedGuide: false,
  verifiedSince: 2015,
  noShows: 0,
  tagline: "Follow the lanes between the Fruška Gora vineyards.",
  profile: buildProfile([
    "The orchards and vineyards that mark the seasons.",
    "The lanes behind the old village cellars.",
    "How quiet it gets when we leave the main road.",
  ]),
  photos: jelenaPhotos,
};
const standardHost = { id: "nikola", name: "Nikola Petrović", photoUrl: null };
const nikolaProfile: HostProfileView = {
  tagline: "Start your day at Futoška Market.",
  profile: buildProfile([
    "The first hour at the market, when vendors set out the day's produce.",
    "The cheese stalls tucked away from the main entrance.",
    "Trying something they have never tasted before.",
  ]),
  photos: [],
};
const standardProfile = {
  ...standardHost,
  ...nikolaProfile,
  bio: "I shop at Futoška Market every week and love introducing visitors to the stalls I know.",
  languages: ["English", "Serbian"],
  isFounder: false,
  licensedGuide: false,
  verifiedSince: null,
  noShows: 0,
};

export const mockHosts: (BookingView["host"] & { plan: Plan })[] = [
  { ...host, plan: "PRO" },
  { ...regionalHost, plan: "PRO" },
  { ...standardHost, plan: "STANDARD" },
];

const noviSad: LocationView = { id: "novi-sad", slug: "novi-sad", name: "Novi Sad", kind: "CITY" };
const fruskaGora: LocationView = {
  id: "fruska-gora-villages",
  slug: "fruska-gora-villages",
  name: "Fruška Gora villages",
  kind: "REGION",
};

const citySlot: SlotView = {
  id: "city-dec-08",
  startsAt: "2026-12-08T09:00:00Z",
  endsAt: "2026-12-08T11:30:00Z",
  spotsLeft: 1,
};
const alternateCitySlot: SlotView = {
  id: "city-dec-10",
  startsAt: "2026-12-10T09:00:00Z",
  endsAt: "2026-12-10T11:30:00Z",
  spotsLeft: 6,
};
const villageSlot: SlotView = {
  id: "villages-dec-09",
  startsAt: "2026-12-09T09:00:00Z",
  endsAt: "2026-12-09T12:00:00Z",
  spotsLeft: 4,
};
const alternateVillageSlot: SlotView = {
  id: "villages-dec-11",
  startsAt: "2026-12-11T09:00:00Z",
  endsAt: "2026-12-11T12:00:00Z",
  spotsLeft: 4,
};

const cityCard: ProgramCardView = {
  id: "novi-sad-danube-walk",
  title: "Novi Sad and the Danube",
  photoUrl: host.photoUrl,
  host,
  location: noviSad,
  tags: ["history", "hidden-gems"],
  priceEur: 24,
  priceMode: "PER_PERSON",
  groupType: "OPEN",
  maxGuests: 6,
  durationMinutes: 150,
  nextSlot: citySlot,
  badges: { verifiedSince: 2018, licensedGuide: hostProfile.licensedGuide, featured: false },
  avgRating: 5,
  reviewCount: 1,
};
const villageCard: ProgramCardView = {
  id: "fruska-gora-village-walk",
  title: "Village lanes and vineyard views",
  photoUrl: regionalHost.photoUrl,
  host: regionalHost,
  location: fruskaGora,
  tags: ["nature", "wine"],
  priceEur: 80,
  priceMode: "PER_GROUP",
  groupType: "PRIVATE",
  maxGuests: 4,
  durationMinutes: 180,
  nextSlot: villageSlot,
  badges: { verifiedSince: regionalProfile.verifiedSince, licensedGuide: false, featured: false },
  avgRating: null,
  reviewCount: 0,
};

const cityProgram: ProgramDetailView = {
  ...cityCard,
  host: { ...hostProfile, verifiedSince: cityCard.badges.verifiedSince, noShows: 0 },
  description: "Walk from Dunavska Street to Petrovaradin Fortress, then follow the river to Štrand.",
  meetingPoint: "Entrance to Danube Park on Dunavska Street",
  stops: [
    { id: "dunavska", order: 1, name: "Dunavska Street", lat: 45.2557, lng: 19.8502, note: null },
    {
      id: "fortress",
      order: 2,
      name: "Petrovaradin Fortress",
      lat: 45.2517,
      lng: 19.8625,
      note: "Look back across the river from the clock tower.",
    },
    { id: "strand", order: 3, name: "Štrand", lat: 45.2414, lng: 19.8486, note: null },
  ],
  reviews: [
    {
      id: "city-tourist-review",
      author: "TOURIST",
      rating: 5,
      text: "I loved seeing the city from the fortress and hearing how the river shaped it.",
      authorName: "Nora",
    },
  ],
  slots: [citySlot, alternateCitySlot],
};
const villageProgram: ProgramDetailView = {
  ...villageCard,
  host: regionalProfile,
  description: "Start in Sremski Karlovci, then travel to Irig for a vineyard walk and winery visit.",
  meetingPoint: "Four Lions Fountain in Sremski Karlovci",
  stops: [
    { id: "karlovci", order: 1, name: "Sremski Karlovci", lat: 45.2028, lng: 19.9345, note: null },
    {
      id: "kovacevic-winery",
      order: 2,
      name: "Kovačević Winery",
      lat: 45.1078,
      lng: 19.8518,
      note: "The final stop is a winery near Irig.",
    },
  ],
  reviews: [],
  slots: [villageSlot, alternateVillageSlot],
};

const eveningSlot: SlotView = {
  id: "evening-dec-12",
  startsAt: "2026-12-12T17:00:00Z",
  endsAt: "2026-12-12T19:00:00Z",
  spotsLeft: 8,
};
const eveningCard: ProgramCardView = {
  id: "novi-sad-music-walk",
  title: "Novi Sad after dark",
  photoUrl: host.photoUrl,
  host,
  location: noviSad,
  tags: ["nightlife", "art-music"],
  priceEur: 19,
  priceMode: "PER_PERSON",
  groupType: "OPEN",
  maxGuests: 8,
  durationMinutes: 120,
  nextSlot: eveningSlot,
  badges: cityCard.badges,
  avgRating: null,
  reviewCount: 0,
};
const eveningProgram: ProgramDetailView = {
  ...eveningCard,
  host: cityProgram.host,
  description: "Explore the music venues and evening gathering spots around Novi Sad's pedestrian center.",
  meetingPoint: "Svetozar Miletić Monument on Liberty Square",
  stops: [
    { id: "liberty-square", order: 1, name: "Liberty Square", lat: 45.2542, lng: 19.8455, note: null },
    { id: "laze-teleckog", order: 2, name: "Laze Telečkog Street", lat: 45.2563, lng: 19.8470, note: null },
  ],
  reviews: [],
  slots: [eveningSlot],
};

const monasterySlot: SlotView = {
  id: "monastery-dec-13",
  startsAt: "2026-12-13T09:00:00Z",
  endsAt: "2026-12-13T11:00:00Z",
  spotsLeft: 4,
};
const monasteryCard: ProgramCardView = {
  id: "krusedol-monastery-walk",
  title: "Krušedol and the orchard paths",
  photoUrl: regionalHost.photoUrl,
  host: regionalHost,
  location: fruskaGora,
  tags: ["history", "nature"],
  priceEur: 60,
  priceMode: "PER_GROUP",
  groupType: "PRIVATE",
  maxGuests: 4,
  durationMinutes: 120,
  nextSlot: monasterySlot,
  badges: villageCard.badges,
  avgRating: null,
  reviewCount: 0,
};
const monasteryProgram: ProgramDetailView = {
  ...monasteryCard,
  host: regionalProfile,
  description: "Visit Krušedol Monastery and walk past the orchards on the edge of the village.",
  meetingPoint: "Krušedol Monastery entrance",
  stops: [
    { id: "krusedol", order: 1, name: "Krušedol Monastery", lat: 45.1197, lng: 19.9425, note: null },
    { id: "krusedol-village", order: 2, name: "Krušedol Selo", lat: 45.1163, lng: 19.9519, note: null },
  ],
  reviews: [],
  slots: [monasterySlot],
};

const marketCard: ProgramCardView = {
  id: "novi-sad-market-walk",
  title: "A morning at Futoška Market",
  photoUrl: standardHost.photoUrl,
  host: standardHost,
  location: noviSad,
  tags: ["food"],
  priceEur: 18,
  priceMode: "PER_PERSON",
  groupType: "OPEN",
  maxGuests: 5,
  durationMinutes: 90,
  nextSlot: null,
  badges: { verifiedSince: null, licensedGuide: false, featured: false },
  avgRating: null,
  reviewCount: 0,
};
const marketProgram: ProgramDetailView = {
  ...marketCard,
  host: standardProfile,
  description: "Browse produce and cheese stalls at Futoška Market, then walk toward Liman.",
  meetingPoint: "Futoška Market entrance on Jevrejska Street",
  stops: [
    { id: "futoska", order: 1, name: "Futoška Market", lat: 45.2486, lng: 19.8358, note: null },
    { id: "liman", order: 2, name: "Liman Park", lat: 45.2380, lng: 19.8404, note: null },
  ],
  reviews: [],
  slots: [],
};

export const mockPrograms: ProgramDetailView[] = [
  cityProgram, villageProgram, eveningProgram, monasteryProgram, marketProgram,
];

const publicCards = [cityCard, villageCard, eveningCard, monasteryCard, marketCard];

function bookingProgram({
  id,
  title,
  meetingPoint,
  durationMinutes,
  priceEur,
  priceMode,
  groupType,
}: ProgramDetailView): BookingView["program"] {
  return { id, title, meetingPoint, durationMinutes, priceEur, priceMode, groupType };
}

function bookingSlot({ id, startsAt, endsAt }: SlotView): BookingView["slot"] {
  return { id, startsAt, endsAt };
}

const bookingDefaults = {
  host,
  createdAt: "2026-12-01T14:00:00Z",
  counterOffer: null,
  finalPriceEur: null,
  hostReply: null,
  contact: null,
  reviews: { tourist: null, host: null },
  canCancel: false,
  canReview: false,
  noShow: { guest: false, host: false },
  canReportNoShow: false,
};

const requested = {
  ...bookingDefaults,
  id: "booking-requested",
  token: "demo-requested",
  status: "REQUESTED",
  program: bookingProgram(cityProgram),
  slot: bookingSlot(citySlot),
  guests: 1,
  message: "Can you tell us about the old town architecture?",
  touristName: "Avery Reed",
  touristEmail: "avery@example.com",
  touristPhone: "+1 202-555-0102",
  canCancel: true,
} satisfies BookingView;

const counterOffered = {
  ...bookingDefaults,
  id: "booking-counter-offered",
  token: "demo-counter-offered",
  status: "COUNTER_OFFERED",
  program: bookingProgram(cityProgram),
  slot: bookingSlot(citySlot),
  guests: 2,
  message: "Would a morning tour of the fortress be possible?",
  touristName: "Sam Flores",
  touristEmail: "sam@example.com",
  touristPhone: null,
  counterOffer: { slot: bookingSlot(alternateCitySlot), priceEur: 44 },
  hostReply: "I can take both of you on Thursday morning for €44 total.",
  canCancel: true,
} satisfies BookingView;

const confirmed = {
  ...bookingDefaults,
  id: "booking-confirmed",
  token: "demo-confirmed",
  status: "CONFIRMED",
  program: bookingProgram(cityProgram),
  slot: bookingSlot(citySlot),
  guests: 5,
  message: "We are looking forward to the fortress.",
  touristName: "Jordan Bell",
  touristEmail: "jordan@example.com",
  touristPhone: "+1 202-555-0105",
  finalPriceEur: cityProgram.priceEur * 5,
  hostReply: "See you at the entrance to Danube Park.",
  contact: { hostPhone: "+381 60 000 0101", hostEmail },
  canCancel: true,
} satisfies BookingView;

// Jelena has no phone on file: contact is still present, hostPhone is null.
const confirmedNoPhone = {
  ...bookingDefaults,
  host: regionalHost,
  id: "booking-confirmed-no-phone",
  token: "demo-confirmed-no-phone",
  status: "CONFIRMED",
  program: bookingProgram(monasteryProgram),
  // Private slot taken by this booking, so it is not listed among the bookable slots.
  slot: { id: "monastery-dec-16", startsAt: "2026-12-16T09:00:00Z", endsAt: "2026-12-16T11:00:00Z" },
  guests: 2,
  message: "Is the monastery open to visitors on weekdays?",
  touristName: "Riley Park",
  touristEmail: "riley@example.com",
  touristPhone: null,
  finalPriceEur: monasteryProgram.priceEur,
  hostReply: "Yes, it is. Meet me at the entrance.",
  contact: { hostPhone: null, hostEmail: "jelena@example.com" },
  canCancel: true,
} satisfies BookingView;

const completed = {
  ...bookingDefaults,
  id: "booking-completed",
  token: "demo-completed",
  status: "COMPLETED",
  program: bookingProgram(cityProgram),
  slot: {
    id: "city-dec-04",
    startsAt: "2026-12-04T09:00:00Z",
    endsAt: "2026-12-04T11:30:00Z",
  },
  guests: 1,
  message: "I'd like to learn more about the riverfront.",
  touristName: "Casey Lin",
  touristEmail: "casey@example.com",
  touristPhone: null,
  finalPriceEur: cityProgram.priceEur,
  canReview: true,
} satisfies BookingView;

const declined = {
  ...bookingDefaults,
  id: "booking-declined",
  token: "demo-declined",
  status: "DECLINED",
  host: regionalHost,
  program: bookingProgram(villageProgram),
  slot: bookingSlot(villageSlot),
  guests: 3,
  message: "Could we start an hour earlier?",
  touristName: "Taylor Shaw",
  touristEmail: "taylor@example.com",
  touristPhone: null,
  hostReply: "I can only meet at the published time that day.",
} satisfies BookingView;

const emailPending = {
  ...bookingDefaults,
  id: "booking-email-pending",
  token: "demo-email-pending",
  status: "EMAIL_PENDING",
  program: bookingProgram(eveningProgram),
  slot: bookingSlot(eveningSlot),
  guests: 2,
  message: "Do we need tickets for any of the venues?",
  touristName: "Robin James",
  touristEmail: "robin@example.com",
  touristPhone: null,
} satisfies BookingView;

const completedReviewed = {
  ...completed,
  id: "booking-completed-reviewed",
  token: "demo-completed-reviewed",
  slot: {
    id: "city-dec-02",
    startsAt: "2026-12-02T09:00:00Z",
    endsAt: "2026-12-02T11:30:00Z",
  },
  message: "I'd love to hear the story behind the fortress.",
  touristName: "Nora",
  touristEmail: "nora@example.com",
  reviews: { tourist: cityProgram.reviews[0], host: null },
  canReview: false,
} satisfies BookingView;

const cancelled = {
  ...bookingDefaults,
  id: "booking-cancelled",
  token: "demo-cancelled",
  status: "CANCELLED",
  program: bookingProgram(eveningProgram),
  slot: bookingSlot(eveningSlot),
  guests: 2,
  message: "Our train schedule changed, so we cancelled the tour.",
  touristName: "Jamie Park",
  touristEmail: "jamie@example.com",
  touristPhone: null,
} satisfies BookingView;

const expired = {
  ...bookingDefaults,
  id: "booking-expired",
  token: "demo-expired",
  status: "EXPIRED",
  program: bookingProgram(cityProgram),
  slot: completed.slot,
  guests: 2,
  message: "Can we join the morning walk?",
  touristName: "Morgan Diaz",
  touristEmail: "morgan@example.com",
  touristPhone: null,
} satisfies BookingView;

export const mockBookings: BookingView[] = [
  emailPending, requested, counterOffered, confirmed, confirmedNoPhone, completed,
  completedReviewed, declined, cancelled, expired,
];

export const mockHostDashboard: HostDashboardView = {
  host: {
    ...host,
    ...milenaProfile,
    email: hostEmail,
    plan: "PRO",
    isFounder: hostProfile.isFounder,
    licensedGuide: hostProfile.licensedGuide,
  },
  subscription: {
    plan: "PRO",
    active: true,
    monthlyPrice: 7,
    currentPeriodEndsAt: "2027-01-01T00:00:00Z",
    isFounder: hostProfile.isFounder,
  },
  limits: {
    programs: { used: 2, max: null },
    locations: { used: 1, max: 3 },
  },
  requests: [requested, counterOffered].map(
    ({ id, status, program, slot, guests, message, touristName, createdAt, counterOffer }) => ({
      id,
      status,
      program: { id: program.id, title: program.title },
      slot,
      guests,
      message,
      touristName,
      createdAt,
      counterOffer,
      guestNoShows: 0,
    }),
  ),
  agreements: [
    {
      id: confirmed.id,
      status: confirmed.status,
      program: { id: confirmed.program.id, title: confirmed.program.title },
      slot: confirmed.slot,
      guests: confirmed.guests,
      touristName: confirmed.touristName,
      touristEmail: confirmed.touristEmail,
      touristPhone: confirmed.touristPhone,
      finalPriceEur: confirmed.finalPriceEur,
    },
  ],
  past: [],
  programs: [cityProgram, eveningProgram].map(({ id, title, location, priceEur, slots }) => ({
    id,
    title,
    location,
    priceEur,
    views: id === cityProgram.id ? 42 : 21,
    upcomingSlots: slots,
  })),
  locations: [
    { location: noviSad, verifiedSince: cityCard.badges.verifiedSince, verification: "APPROVED" },
  ],
};

export const mockStandardHostDashboard: HostDashboardView = {
  host: {
    ...standardHost,
    ...nikolaProfile,
    email: "nikola@example.com",
    plan: "STANDARD",
    isFounder: false,
    licensedGuide: false,
  },
  subscription: {
    plan: "STANDARD",
    active: true,
    monthlyPrice: 5,
    currentPeriodEndsAt: "2026-12-20T00:00:00Z",
    isFounder: false,
  },
  limits: {
    programs: { used: 1, max: 3 },
    locations: { used: 1, max: 1 },
  },
  requests: [],
  agreements: [],
  past: [],
  programs: [
    {
      id: marketProgram.id,
      title: marketProgram.title,
      location: marketProgram.location,
      priceEur: marketProgram.priceEur,
      views: 12,
      upcomingSlots: marketProgram.slots,
    },
  ],
  locations: [{ location: noviSad, verifiedSince: null, verification: null }],
};

export function getMockProgram(id: string): ProgramDetailView | null {
  return mockPrograms.find((program) => program.id === id) ?? null;
}

export function getMockBooking(token: string): BookingView | null {
  return mockBookings.find((booking) => booking.token === token) ?? null;
}

type SearchFilter = SlotFilter & {
  kind: "CITY" | "REGION" | "BOTH";
  locationSlug?: string;
  tags: Tag[];
};

type SearchResult = { featured: ProgramCardView[]; organic: ProgramCardView[] };

function hostPlan(card: ProgramCardView): Plan {
  return mockHosts.find((mockHost) => mockHost.id === card.host.id)?.plan ?? "STANDARD";
}

/** Ranks cards with domain rankPrograms, then maps the RankInput results back to cards. */
export function rankMockCards(cards: ProgramCardView[], tags: Tag[]): SearchResult {
  const inputs: RankInput[] = cards.map((card) => ({
    id: card.id,
    tags: card.tags,
    plan: hostPlan(card),
    verified: card.badges.verifiedSince !== null,
    avgRating: card.avgRating,
  }));
  const byId = new Map<string, ProgramCardView>();
  for (const card of cards) if (!byId.has(card.id)) byId.set(card.id, card);

  const { featured, organic } = rankPrograms(inputs, tags);
  const toCards = (items: RankInput[], isFeatured: boolean) =>
    items.map((item) => {
      const card = byId.get(item.id);
      if (!card) throw new Error(`Unknown ranked program ${item.id}`);
      return { ...card, badges: { ...card.badges, featured: isFeatured } };
    });

  return { featured: toCards(featured, true), organic: toCards(organic, false) };
}

function rankMockPrograms(filter: SearchFilter): SearchResult {
  const { kind, locationSlug, tags, date, guests } = filter;
  const filtered = publicCards.filter(
    (card) =>
      (kind === "BOTH" || card.location.kind === kind) &&
      (locationSlug === undefined || card.location.slug === locationSlug),
  );
  if (date === undefined && guests === undefined) return rankMockCards(filtered, tags);

  const qualifying = filtered.flatMap((card) => {
    const nextSlot = getMockProgram(card.id)?.slots.find((slot) => matchesSlotFilter(slot, filter));
    return nextSlot ? [{ ...card, nextSlot }] : [];
  });
  return rankMockCards(qualifying, tags);
}

export const mockSearchResult: SearchResult = rankMockPrograms({ kind: "BOTH", tags: [] });

export async function searchMockPrograms(filter: SearchFilter): Promise<SearchResult> {
  const error = slotFilterError(filter);
  if (error !== null) throw new BookingError("INVALID_INPUT", error);
  return rankMockPrograms(filter);
}
