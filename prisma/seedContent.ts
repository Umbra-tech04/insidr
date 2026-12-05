// Final demo content (T15). Hosts and tourists are made up; places are real and their
// coordinates were checked on OpenStreetMap (Nominatim) on 2026-12-05.
// Days are calendar days relative to the seed day in Europe/Belgrade (1 = tomorrow), times are Belgrade wall clock.
import type { Plan } from "../src/lib/domain/plans";
import type { Tag } from "../src/lib/domain/tags";

type LocationSlug = "novi-sad" | "fruska-gora-villages";

export const LOCATIONS = [
  { slug: "novi-sad", name: "Novi Sad", kind: "CITY" },
  { slug: "fruska-gora-villages", name: "Fruška Gora villages", kind: "REGION" },
] as const;

const PLACES = {
  libertySquare: { name: "Liberty Square (Trg slobode)", lat: 45.25552, lng: 19.8458 },
  dunavska: { name: "Dunavska Street", lat: 45.25653, lng: 19.84923 },
  zmajJovina: { name: "Zmaj Jovina Street", lat: 45.25617, lng: 19.84703 },
  lazeTeleckog: { name: "Laze Telečkog Street", lat: 45.25662, lng: 19.84564 },
  synagogue: { name: "Novi Sad Synagogue", lat: 45.25306, lng: 19.8408 },
  futogMarket: { name: "Futog Market (Futoška pijaca)", lat: 45.25289, lng: 19.83711 },
  strand: { name: "Štrand beach", lat: 45.23631, lng: 19.84654 },
  chineseQuarter: { name: "Chinese Quarter (Kineska četvrt)", lat: 45.23711, lng: 19.84255 },
  danubeQuay: { name: "Danube quay (Kej žrtava racije)", lat: 45.25187, lng: 19.85559 },
  libertyBridge: { name: "Liberty Bridge", lat: 45.23489, lng: 19.84823 },
  fishermansIsland: { name: "Fisherman's Island (Ribarsko ostrvo)", lat: 45.23271, lng: 19.83789 },
  universitySquare: { name: "Dositej Obradović Square (university campus)", lat: 45.24631, lng: 19.85238 },
  lowerTown: { name: "Petrovaradin Lower Town (Podgrađe)", lat: 45.25485, lng: 19.86164 },
  clockTower: { name: "Petrovaradin clock tower", lat: 45.25351, lng: 19.86127 },
  fortress: { name: "Petrovaradin Fortress", lat: 45.25216, lng: 19.86383 },
  karlovciSquare: { name: "Branko Radičević Square, Sremski Karlovci", lat: 45.20318, lng: 19.93389 },
  patriarchalCourt: { name: "Patriarchal Court, Sremski Karlovci", lat: 45.20341, lng: 19.93461 },
  fourLions: { name: "Four Lions fountain, Sremski Karlovci", lat: 45.20289, lng: 19.93386 },
  karlovciGymnasium: { name: "Karlovci Gymnasium", lat: 45.20186, lng: 19.93372 },
  chapelOfPeace: { name: "Chapel of Peace, Sremski Karlovci", lat: 45.19746, lng: 19.94093 },
  krusedol: { name: "Krušedol Monastery", lat: 45.11948, lng: 19.9404 },
  novoHopovo: { name: "Novo Hopovo Monastery", lat: 45.12827, lng: 19.84624 },
  iriskiVenac: { name: "Iriški venac", lat: 45.14985, lng: 19.82958 },
  brankosGrave: { name: "Branko Radičević's grave, Stražilovo", lat: 45.16696, lng: 19.91415 },
  strazilovoPeak: { name: "Stražilovo peak", lat: 45.15979, lng: 19.90479 },
} as const;

type Place = (typeof PLACES)[keyof typeof PLACES];

export type ProgramContent = {
  title: string;
  description: string;
  locationSlug: LocationSlug;
  tags: Tag[];
  priceEur: number;
  priceMode: "PER_PERSON" | "PER_GROUP";
  groupType: "PRIVATE" | "OPEN";
  maxGuests: number;
  durationMinutes: number;
  meetingPoint: string;
  views: number;
  stops: (Place & { note?: string })[];
  /** Titles of earlier seed versions: on re-run a program still under one of them is renamed, not duplicated. */
  formerTitles?: string[];
  /** Belgrade wall-clock start, "HH:MM". */
  time: string;
  /** Start times of earlier seed versions: on re-run their slots move to `time` (seeded bookings) or are removed (unbooked). */
  formerTimes?: string[];
  /** Calendar days from the seed day (1 = tomorrow). */
  days: number[];
};

type HostContent = {
  key: string;
  email: string;
  name: string;
  phone: string | null;
  bio: string;
  languages: string;
  /** One sentence in the host's voice, at most 120 characters. */
  tagline: string;
  /** One answer per PROFILE_QUESTIONS entry, in the same order, each at most 300 characters. */
  answers: [string, string, string];
  /** Gallery in order; the first one is also Host.photoUrl. Files live in public/hosts, credits in public/hosts/CREDITS.md. */
  photos: string[];
  plan: Plan;
  isFounder: boolean;
  licensedGuide: boolean;
  /** "expired": the last subscription period ended 10 days before the seed day. */
  subscription: "active" | "expired";
  /**
   * verifiedSince + verifiedDocType: verified local (badge and an approved verification).
   *   decidedBy (default ADMIN), aiConfidence and decidedDaysAgo (default 30) shape the admin's "Recent decisions".
   *   The AI decides only at aiConfidence >= AI_MIN_CONFIDENCE (0.8).
   * pendingVerification: not verified yet, with a document waiting in the admin queue.
   *   suggestion: what the AI read from it (below 0.8, so the admin decides) and the fake demo file in prisma/demo-docs.
   */
  locations: {
    slug: LocationSlug;
    verifiedSince?: number;
    verifiedDocType?: string;
    decidedBy?: "AI" | "ADMIN";
    aiConfidence?: number;
    decidedDaysAgo?: number;
    pendingVerification?: boolean;
    suggestion?: { docType: string; sinceYear: number; aiConfidence: number; file: DemoDocument };
  }[];
  programs: ProgramContent[];
};

export const DEMO_PASSWORD = "demo1234";

/** The three seeded photos of a host: public/hosts/<slug>/1.jpg … 3.jpg. */
const hostPhotos = (slug: string) => [1, 2, 3].map((n) => `/hosts/${slug}/${n}.jpg`);

export const HOSTS: HostContent[] = [
  {
    key: "mila",
    email: "demo@insidr.app",
    name: "Mila Kovačević",
    phone: "+381 60 000 0001",
    bio: "Born on Liman, cooking since I could reach the stove. I show friends of friends where Novi Sad really eats and goes out.",
    languages: "en,sr",
    tagline: "I'll feed you the Novi Sad my friends eat, from the Futog market at dawn to a late plate of ćevapi.",
    answers: [
      "The pace. Mornings start with coffee on Zmaj Jovina, lunch is long and nobody rushes, and on summer nights Laze Telečkog is one big terrace. Novi Sad is small enough to walk and it still surprises me.",
      "The back stalls of the Futog market (Futoška pijaca), where farmers from Srem sell kajmak, paprika and homemade sausages. Come in the morning, when the market is at its busiest, taste everything and buy the cheese the grandmothers buy.",
      "Real sarma and fresh kajmak, a glass of rakija somebody's uncle made, and the feeling that you ate with a friend's family instead of from a tourist menu.",
    ],
    photos: hostPhotos("mila-kovacevic"),
    plan: "STANDARD",
    isFounder: true,
    licensedGuide: false,
    subscription: "active",
    locations: [{ slug: "novi-sad", verifiedSince: 2016, verifiedDocType: "RENTAL_CONTRACT", decidedBy: "AI", aiConfidence: 0.93, decidedDaysAgo: 2 }],
    programs: [
      {
        title: "Old Town food walk",
        description:
          "Start at the market with burek and kajmak, taste Vojvodina sausages and finish with a sweet in the old town. Bring an appetite.",
        locationSlug: "novi-sad",
        tags: ["food", "hidden-gems"],
        priceEur: 18,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 6,
        durationMinutes: 150,
        meetingPoint: "Futog Market, main entrance",
        views: 87,
        stops: [PLACES.futogMarket, PLACES.synagogue, PLACES.zmajJovina, PLACES.dunavska],
        time: "08:30",
        /** Earlier seeds started the walk at 18:00; those slots are moved or removed on re-run. */
        formerTimes: ["18:00"],
        days: [2, 4, 7, 10, 13],
      },
      {
        title: "Novi Sad bar evening with a local",
        description: "Three bars I actually go to, from a quiet wine bar to a loud courtyard with live music. No tourist traps.",
        locationSlug: "novi-sad",
        tags: ["nightlife", "art-music"],
        priceEur: 12,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 8,
        durationMinutes: 180,
        meetingPoint: "Liberty Square, in front of the City Hall",
        views: 64,
        stops: [PLACES.libertySquare, PLACES.lazeTeleckog, PLACES.zmajJovina, PLACES.dunavska],
        time: "21:00",
        days: [3, 5, 9, 12],
      },
    ],
  },
  {
    key: "stevan",
    email: "host2@insidr.app",
    name: "Stevan Radić",
    phone: "+381 60 000 0002",
    bio: "My family has made wine in Sremski Karlovci for three generations. I'll pour you bermet, the spiced dessert wine the town is known for.",
    languages: "en,sr,de",
    tagline: "Three generations of my family have made wine in Karlovci, and I still open every bottle like it's the first.",
    answers: [
      "The town smells of wine at harvest time. In late September all of Karlovci celebrates the grape harvest, the cellars open their doors and the baroque square fills with music.",
      "The old cellars under the houses around the Patriarchal Court. From the street you see a plain wooden gate; inside, brick vaults have kept the wine cool for centuries.",
      "Bermet, the dark, spiced dessert wine of Karlovci, made with herbs and dried fruit. Guests taste it in the cellar next to our riesling and portugieser and usually leave with a bottle.",
    ],
    photos: hostPhotos("stevan-radic"),
    plan: "STANDARD",
    isFounder: false,
    licensedGuide: false,
    subscription: "active",
    locations: [{ slug: "fruska-gora-villages", verifiedSince: 1986, verifiedDocType: "UTILITY_BILL", decidedBy: "AI", aiConfidence: 0.86, decidedDaysAgo: 21 }],
    programs: [
      {
        title: "Karlovci wine cellars and bermet",
        description: "Visit two family cellars, taste bermet and local white wines, and walk the baroque centre between glasses.",
        locationSlug: "fruska-gora-villages",
        tags: ["wine", "history", "family-roots"],
        priceEur: 22,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 8,
        durationMinutes: 180,
        meetingPoint: "Four Lions fountain, Sremski Karlovci",
        views: 118,
        stops: [PLACES.fourLions, PLACES.karlovciSquare, PLACES.patriarchalCourt, PLACES.karlovciGymnasium],
        time: "15:00",
        days: [1, 4, 8, 11, 14],
      },
    ],
  },
  {
    key: "nikola",
    email: "nikola.varga@example.com",
    name: "Nikola Varga",
    phone: "+381 60 000 0003",
    bio: "Licensed tourist guide and history teacher. I know every gate of the fortress and most of the legends about it.",
    languages: "en,sr,hu",
    tagline: "I teach history for a living and tell the fortress stories for love, from the back-to-front clock to the tunnels below.",
    answers: [
      "Petrovaradin Fortress above the Danube. From the walls you see the whole city, the bridges and the plain beyond, and every gate has a story from the Habsburg days, when people called it the Gibraltar of the Danube.",
      "The underground military galleries: kilometres of tunnels on four levels under the fortress. Most visitors only see the entrance; I take small groups further in with a lamp and a good story.",
      "The clock tower with its swapped hands: the big hand shows the hours, so boatmen on the Danube could read the time from afar. Everyone checks their own watch afterwards.",
    ],
    photos: hostPhotos("nikola-varga"),
    plan: "PRO",
    isFounder: false,
    licensedGuide: true,
    subscription: "active",
    locations: [
      // The AI was unsure (below 0.8), so the admin approved.
      { slug: "novi-sad", verifiedSince: 2009, verifiedDocType: "GUIDE_LICENCE", decidedBy: "ADMIN", aiConfidence: 0.64, decidedDaysAgo: 5 },
      { slug: "fruska-gora-villages" },
    ],
    programs: [
      {
        title: "Petrovaradin Fortress: stories from the walls",
        description: "A private walk from the Lower Town up to the clock tower with swapped hands, with the fortress history told for your group.",
        locationSlug: "novi-sad",
        tags: ["history", "family-roots"],
        priceEur: 45,
        priceMode: "PER_GROUP",
        groupType: "PRIVATE",
        maxGuests: 6,
        durationMinutes: 120,
        meetingPoint: "Petrovaradin Lower Town, Beogradska Street",
        views: 102,
        stops: [PLACES.lowerTown, PLACES.clockTower, PLACES.fortress],
        time: "10:00",
        days: [1, 3, 6, 9, 12],
      },
      {
        title: "Baroque Sremski Karlovci walk",
        description: "The patriarchs, the old gymnasium and the Chapel of Peace, built where the 1699 Treaty of Karlowitz was signed, in two relaxed hours.",
        locationSlug: "fruska-gora-villages",
        tags: ["history", "hidden-gems", "family-roots"],
        priceEur: 15,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 10,
        durationMinutes: 120,
        meetingPoint: "Branko Radičević Square, by the fountain",
        views: 41,
        stops: [PLACES.karlovciSquare, PLACES.patriarchalCourt, PLACES.karlovciGymnasium, PLACES.chapelOfPeace],
        time: "14:00",
        days: [2, 5, 8, 11, 14],
      },
    ],
  },
  {
    key: "ana",
    email: "ana.lukic@example.com",
    name: "Ana Lukić",
    phone: "+381 60 000 0004",
    bio: "Runner, street-art fan and a decent cook. I moved to Novi Sad for work and never left.",
    languages: "en,sr",
    tagline: "I came to Novi Sad for a job and stayed for the river, the murals and the long Sunday lunches.",
    answers: [
      "The Danube quay. You can run from the Liberty Bridge past Štrand and Sunčani kej for kilometres without crossing a road, and before eight in the morning the city is still quiet.",
      "The Chinese Quarter (Kineska četvrt), an old factory yard that artists and musicians took over. The walls change every few months, so even I find a new mural each time I go.",
      "A run along the river, coffee on the quay, a walk through the street art and a home-cooked lunch at my place: paprikash and strudel made with whatever the market had that morning.",
    ],
    photos: hostPhotos("ana-lukic"),
    plan: "PRO",
    isFounder: false,
    licensedGuide: false,
    subscription: "active",
    locations: [{ slug: "novi-sad", verifiedSince: 2018, verifiedDocType: "EMPLOYER_CERTIFICATE", decidedBy: "ADMIN", aiConfidence: 0.72, decidedDaysAgo: 12 }],
    programs: [
      {
        title: "Morning run on the Danube quay",
        description: "An easy 5 km along the river and over the Liberty Bridge, then coffee. All paces welcome.",
        locationSlug: "novi-sad",
        tags: ["sport", "nature"],
        priceEur: 8,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 10,
        durationMinutes: 60,
        meetingPoint: "Danube quay, by the Danube Park steps",
        views: 23,
        stops: [PLACES.danubeQuay, PLACES.libertyBridge, PLACES.strand],
        time: "08:00",
        days: [1, 3, 5, 8, 12],
      },
      {
        title: "Street art in the Chinese Quarter",
        description: "Old factory halls turned into studios and murals. Meet the people who paint them, if they're around.",
        locationSlug: "novi-sad",
        tags: ["art-music", "hidden-gems"],
        priceEur: 12,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 8,
        durationMinutes: 120,
        meetingPoint: "Chinese Quarter, main gate",
        views: 55,
        stops: [PLACES.chineseQuarter, PLACES.strand, PLACES.libertyBridge],
        time: "16:00",
        days: [2, 4, 7, 10, 13],
      },
      {
        title: "Home-cooked Vojvodina lunch",
        description: "We shop at the market together, then cook paprikash and strudel at my place. For one group only.",
        locationSlug: "novi-sad",
        tags: ["food", "family-roots"],
        priceEur: 40,
        priceMode: "PER_GROUP",
        groupType: "PRIVATE",
        maxGuests: 5,
        durationMinutes: 150,
        meetingPoint: "Futog Market, flower stalls",
        views: 76,
        stops: [PLACES.futogMarket, PLACES.libertySquare],
        time: "12:30",
        days: [2, 6, 9, 13],
      },
    ],
  },
  {
    key: "milan",
    email: "milan.popovic@example.com",
    name: "Milan Popović",
    phone: "+381 60 000 0005",
    bio: "I grew up between the monasteries of Fruška Gora and drive the back roads every week.",
    languages: "en,sr,ru",
    tagline: "I grew up between the Fruška Gora monasteries and still drive the back roads every week to find a quieter view.",
    answers: [
      "The mountain itself. Fruška Gora is low and gentle, but its forests hide sixteen monasteries, with lime trees in the yards, old frescoes and a silence you never find in the city.",
      "Novo Hopovo early in the morning, before any coach arrives. The stone church in the middle of the yard is one of the oldest on the mountain, and you can hear every bird.",
      "Krušedol, where Serbian royals and patriarchs are buried, the frescoes of Novo Hopovo, and the drive between them, with a stop at Iriški venac to look out over all of Srem.",
    ],
    photos: hostPhotos("milan-popovic"),
    plan: "STANDARD",
    isFounder: true,
    licensedGuide: false,
    subscription: "active",
    locations: [{ slug: "fruska-gora-villages", verifiedSince: 2012, verifiedDocType: "UTILITY_BILL", decidedBy: "AI", aiConfidence: 0.91, decidedDaysAgo: 16 }],
    programs: [
      {
        title: "Fruška Gora monasteries by car",
        description: "Krušedol and Novo Hopovo by car, with a stop for lunch at Iriški venac. Private, up to four guests.",
        locationSlug: "fruska-gora-villages",
        tags: ["history", "nature", "family-roots"],
        priceEur: 60,
        priceMode: "PER_GROUP",
        groupType: "PRIVATE",
        maxGuests: 4,
        durationMinutes: 300,
        meetingPoint: "Pick-up at Branko Radičević Square, Sremski Karlovci",
        views: 49,
        stops: [PLACES.krusedol, PLACES.novoHopovo, PLACES.iriskiVenac],
        time: "09:30",
        days: [2, 5, 9, 12],
      },
    ],
  },
  {
    key: "ivana",
    email: "ivana.saric@example.com",
    name: "Ivana Šarić",
    phone: "+381 60 000 0006",
    bio: "Mountain-bike and hiking guide at weekends, nurse during the week. Fruška Gora is my backyard.",
    languages: "en,sr",
    tagline: "Nurse during the week, trail guide at weekends: Fruška Gora is my backyard.",
    answers: [
      "How fast you leave the city behind. Twenty minutes from Novi Sad you are in beech and oak forest on marked trails, with views over the Danube, and on a weekday you hardly meet anyone.",
      "The forest above Stražilovo. The path up from Brankov čardak to Branko Radičević's grave is steep and quiet, and in spring the ground is covered in wild garlic.",
      "The view from the ridge after a proper climb, the smell of the forest after rain and a cold drink back down at Brankov čardak at the end. I plan every route for your pace, by bike or on foot.",
    ],
    photos: hostPhotos("ivana-saric"),
    plan: "STANDARD",
    isFounder: true,
    licensedGuide: false,
    subscription: "active",
    locations: [
      {
        slug: "fruska-gora-villages",
        pendingVerification: true,
        suggestion: { docType: "UTILITY_BILL", sinceYear: 2019, aiConfidence: 0.58, file: "demo-utility-bill.png" },
      },
    ],
    programs: [
      {
        title: "Stražilovo forest hike",
        description: "From the baroque square up through the forest to the poet's grave and the Stražilovo peak. Good shoes needed.",
        locationSlug: "fruska-gora-villages",
        tags: ["nature", "sport"],
        priceEur: 10,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 10,
        durationMinutes: 180,
        meetingPoint: "Branko Radičević Square, Sremski Karlovci",
        views: 31,
        stops: [PLACES.karlovciSquare, PLACES.brankosGrave, PLACES.strazilovoPeak],
        time: "10:00",
        days: [3, 6, 10, 13],
      },
    ],
  },
  {
    key: "luka",
    email: "luka.djordjevic@example.com",
    name: "Luka Đorđević",
    phone: "+381 60 000 0007",
    bio: "Fourth-year engineering student. I know where you get the biggest pljeskavica for the least money.",
    languages: "en,sr",
    tagline: "Fourth-year engineering student who knows where the pljeskavica is biggest and the beer is cheapest.",
    answers: [
      "It's a student town. The campus sits right by the Danube, everything is within walking or cycling distance, and any night of the week there is a gig, a quiz or a terrace full of people.",
      "The small record shops and bars in the Old Town courtyards, where you dig through crates of Yugoslav vinyl while somebody's band plays in the corner.",
      "A pljeskavica bigger than your plate for a few euros, a terrace on Laze Telečkog, and a night of live music that ends with new friends.",
    ],
    photos: hostPhotos("luka-djordjevic"),
    plan: "STANDARD",
    isFounder: false,
    licensedGuide: false,
    subscription: "active",
    locations: [{ slug: "novi-sad", verifiedSince: 2023, verifiedDocType: "STUDENT_CERTIFICATE", decidedBy: "AI", aiConfidence: 0.88, decidedDaysAgo: 9 }],
    programs: [
      {
        title: "Student life and cheap eats",
        description: "The campus, the canteens locals sneak into and the best late-night grill, on a student budget.",
        locationSlug: "novi-sad",
        tags: ["food", "nightlife"],
        priceEur: 10,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 6,
        durationMinutes: 150,
        meetingPoint: "Dositej Obradović Square, by the university rectorate",
        views: 38,
        stops: [PLACES.universitySquare, PLACES.strand, PLACES.lazeTeleckog],
        time: "19:00",
        days: [1, 4, 8, 11],
      },
      {
        title: "Live music and vinyl bars",
        description: "Jazz, rock and a record shop that turns into a bar after dark. I'll introduce you to the regulars.",
        locationSlug: "novi-sad",
        tags: ["art-music", "nightlife"],
        priceEur: 14,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 6,
        durationMinutes: 180,
        meetingPoint: "Laze Telečkog Street, at the Zmaj Jovina end",
        views: 27,
        stops: [PLACES.lazeTeleckog, PLACES.zmajJovina, PLACES.dunavska],
        time: "22:00",
        days: [3, 6, 10, 14],
      },
    ],
  },
  {
    key: "zoran",
    email: "zoran.horvat@example.com",
    name: "Zoran Horvat",
    phone: "+381 60 000 0008",
    bio: "Fisherman and cook on the Danube. Ask me about the river, the islands and the best fish paprikash.",
    languages: "en,sr,hu",
    tagline: "Fisherman and cook on the Danube: I'll take you to the islands and cook fish paprikash the way my father did.",
    answers: [
      "The river. The Danube at Novi Sad is wide and slow, with willow islands, sandbanks and herons, and you can be on the water ten minutes after leaving the city centre.",
      "The side channel behind Fisherman's Island (Ribarsko ostrvo), where boats and old huts sit on the water and fishermen still mend their nets in the evening.",
      "Fish paprikash cooked in a kettle over a wood fire on the riverbank, with carp, catfish and plenty of paprika, eaten slowly while the sun goes down over the water.",
    ],
    photos: hostPhotos("zoran-horvat"),
    plan: "STANDARD",
    isFounder: false,
    licensedGuide: false,
    subscription: "expired",
    locations: [
      {
        slug: "novi-sad",
        pendingVerification: true,
        suggestion: { docType: "RENTAL_CONTRACT", sinceYear: 2015, aiConfidence: 0.74, file: "demo-rental-contract.png" },
      },
    ],
    programs: [
      {
        title: "Fish paprikash evening on Fisherman's Island",
        formerTitles: ["Fish soup evening on Fisherman's Island"],
        description: "Fish paprikash cooked in a kettle over the fire, by the river, for one group.",
        locationSlug: "novi-sad",
        tags: ["food", "family-roots"],
        priceEur: 35,
        priceMode: "PER_GROUP",
        groupType: "PRIVATE",
        maxGuests: 6,
        durationMinutes: 180,
        meetingPoint: "At the entrance to Ribarsko ostrvo (Fisherman's Island); the exact spot is agreed after booking",
        views: 12,
        stops: [PLACES.fishermansIsland, PLACES.libertyBridge],
        time: "17:00",
        days: [2, 5, 9],
      },
    ],
  },
  {
    key: "eva",
    email: "eva.molnar@example.com",
    name: "Eva Molnár",
    phone: null,
    bio: "Hungarian-Serbian baker from Karlovci. My grandmother's kuglof recipe is the one thing I never change.",
    languages: "hu,en,sr",
    tagline: "My grandmother baked kuglof in Karlóca, and I'll help you find the village your own family came from.",
    answers: [
      "Karlovci was always a town of many languages. My grandmother spoke Hungarian at home, Serbian at the market and German with the neighbours, and the baroque streets still keep traces of all of them.",
      "The Catholic churchyard and the quiet side streets above the centre, where Hungarian and German families once lived. Old gravestones and house signs there have helped more than one guest find a family name.",
      "Baking kuglof together in my kitchen, a walk through the village with someone who speaks your grandparents' language, and the moment you stand in front of the house your family left.",
    ],
    photos: hostPhotos("eva-molnar"),
    plan: "STANDARD",
    isFounder: false,
    licensedGuide: false,
    subscription: "active",
    locations: [{ slug: "fruska-gora-villages", verifiedSince: 2004, verifiedDocType: "UTILITY_BILL", decidedBy: "ADMIN", decidedDaysAgo: 30 }],
    programs: [
      {
        title: "Kuglof baking in a Karlovci kitchen",
        description: "Bake the local kuglof cake from scratch and take it home. Coffee and stories included.",
        locationSlug: "fruska-gora-villages",
        tags: ["food", "hidden-gems"],
        priceEur: 35,
        priceMode: "PER_GROUP",
        groupType: "PRIVATE",
        maxGuests: 4,
        durationMinutes: 150,
        meetingPoint: "Four Lions fountain, Sremski Karlovci",
        views: 9,
        stops: [PLACES.fourLions, PLACES.karlovciSquare],
        time: "11:00",
        days: [1, 4, 7, 11, 14],
      },
    ],
  },
];

/** Fake sample documents (prisma/demo-docs), copied into the private upload folder by npm run setup. */
export const DEMO_DOCUMENTS = ["demo-utility-bill.png", "demo-rental-contract.png"] as const;
export type DemoDocument = (typeof DEMO_DOCUMENTS)[number];

type ReviewContent = { rating: number; text: string };

type BookingContent = {
  /** With the program, the booking's natural key: re-runs find it by e-mail + program and keep its token. */
  touristEmail: string;
  touristName: string;
  hostKey: string;
  programTitle: string;
  /** Calendar day relative to the seed day; negative = in the past. Uses the program's time. */
  day: number;
  guests: number;
  message: string;
  status: "CONFIRMED" | "REQUESTED";
  reviews?: { tourist: ReviewContent; host: ReviewContent };
  /** A past agreed tour one side missed: the other side reported it a few hours after the start. Never with reviews. */
  noShow?: "GUEST" | "HOST";
  /** Demo bookings get a dev mail with their link and are printed by npm run setup. */
  demo?: "pastBooking" | "pendingRequest";
};

export const BOOKINGS: BookingContent[] = [
  {
    touristEmail: "emma.clarke@example.com",
    touristName: "Emma Clarke",
    hostKey: "mila",
    programTitle: "Old Town food walk",
    day: -1,
    guests: 2,
    message: "We're vegetarian-ish, but happy to try the sausages.",
    status: "CONFIRMED",
    demo: "pastBooking",
  },
  {
    touristEmail: "lukas.becker@example.com",
    touristName: "Lukas Becker",
    hostKey: "mila",
    programTitle: "Old Town food walk",
    day: 2,
    guests: 3,
    message: "Three friends from Munich, first time in Serbia. Can we start a bit later?",
    status: "REQUESTED",
    demo: "pendingRequest",
  },
  {
    touristEmail: "sofia.rossi@example.com",
    touristName: "Sofia Rossi",
    hostKey: "stevan",
    programTitle: "Karlovci wine cellars and bermet",
    day: -4,
    guests: 2,
    message: "",
    status: "CONFIRMED",
    reviews: {
      tourist: { rating: 5, text: "Stevan's family cellar was the highlight of our trip. The bermet is dangerous!" },
      host: { rating: 5, text: "Curious and lovely guests, welcome back any time." },
    },
  },
  {
    touristEmail: "james.walker@example.com",
    touristName: "James Walker",
    hostKey: "nikola",
    programTitle: "Petrovaradin Fortress: stories from the walls",
    day: -5,
    guests: 4,
    message: "Family with two teenagers.",
    status: "CONFIRMED",
    reviews: {
      tourist: { rating: 5, text: "Even our teenagers put their phones away. Nikola knows everything about the fortress." },
      host: { rating: 4, text: "Great family, a bit late at the start." },
    },
  },
  {
    touristEmail: "chloe.martin@example.com",
    touristName: "Chloé Martin",
    hostKey: "ana",
    programTitle: "Home-cooked Vojvodina lunch",
    day: -3,
    guests: 3,
    message: "",
    status: "CONFIRMED",
    reviews: {
      tourist: { rating: 5, text: "We cooked paprikaš in Ana's kitchen and left with the recipe. Perfect." },
      host: { rating: 5, text: "They chopped the onions without complaining. Ideal guests." },
    },
  },
  {
    touristEmail: "tomasz.nowak@example.com",
    touristName: "Tomasz Nowak",
    hostKey: "milan",
    programTitle: "Fruška Gora monasteries by car",
    day: -6,
    guests: 2,
    message: "",
    status: "CONFIRMED",
    reviews: {
      tourist: { rating: 4, text: "Beautiful monasteries and a great lunch stop. A long day, but worth it." },
      host: { rating: 5, text: "Polite and punctual." },
    },
  },
  {
    touristEmail: "hannah.schmidt@example.com",
    touristName: "Hannah Schmidt",
    hostKey: "ivana",
    programTitle: "Stražilovo forest hike",
    day: -7,
    guests: 1,
    message: "Solo traveller, reasonably fit.",
    status: "CONFIRMED",
    reviews: {
      tourist: { rating: 5, text: "Ivana picked the perfect pace and the forest was stunning in the autumn colours." },
      host: { rating: 5, text: "Great company on the trail." },
    },
  },
  {
    // Did not come; the same guest's later request below shows hosts "Missed 1 agreed tour before".
    touristEmail: "jonas.brandt@example.com",
    touristName: "Jonas Brandt",
    hostKey: "luka",
    programTitle: "Live music and vinyl bars",
    day: -2,
    guests: 2,
    message: "Two of us, big jazz fans.",
    status: "CONFIRMED",
    noShow: "GUEST",
  },
  {
    touristEmail: "jonas.brandt@example.com",
    touristName: "Jonas Brandt",
    hostKey: "stevan",
    programTitle: "Karlovci wine cellars and bermet",
    day: 4,
    guests: 2,
    message: "Could we taste bermet from two cellars?",
    status: "REQUESTED",
  },
  {
    // Zoran's plan has expired and he is hidden from search, so no listed host shows a missed tour.
    touristEmail: "olivia.brown@example.com",
    touristName: "Olivia Brown",
    hostKey: "zoran",
    programTitle: "Fish paprikash evening on Fisherman's Island",
    day: -8,
    guests: 3,
    message: "",
    status: "CONFIRMED",
    noShow: "HOST",
  },
];
