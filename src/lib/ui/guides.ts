import { slotFilterError } from "@/lib/domain/searchFilter";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { listCategories } from "@/lib/services/categories";
import { getProgram as loadProgram, searchPrograms } from "@/lib/services/queries";
import type {
  BadgesView,
  HostSummaryView,
  LocationView,
  PriceMode,
  ProgramCardView,
  ProgramDetailView,
  ReviewView,
  SlotView,
  Tag,
} from "@/lib/views";
import { findPlace, rankLocals, type RootsLang } from "./roots";

// The backend returns one card per tour; the visitor side shows one card per host.

/** One lookup per tour per request (page + metadata share it), so a visit is counted once. */
export const getProgram = cache((id: string) => loadProgram(id));

/** The interest categories in display order, read once per request. */
export const getCategories = cache(() => listCategories());

export type GuideCard = {
  host: HostSummaryView;
  location: LocationView;
  firstProgramId: string;
  tourCount: number;
  tags: Tag[];
  fromPriceEur: number;
  priceMode: PriceMode;
  nextSlot: SlotView | null;
  badges: BadgesView;
  avgRating: number | null;
  reviewCount: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

/** One host = one card. Input order is kept: a host stands where their first tour stood. */
export function groupByGuide(cards: ProgramCardView[]): GuideCard[] {
  const byHost = new Map<string, ProgramCardView[]>();
  for (const c of cards) byHost.set(c.host.id, [...(byHost.get(c.host.id) ?? []), c]);
  return [...byHost.values()].map((tours) => {
    const [first] = tours;
    const cheapest = tours.reduce((a, b) => (b.priceEur < a.priceEur ? b : a));
    const slots = tours.flatMap((t) => (t.nextSlot ? [t.nextSlot] : []));
    const reviewCount = tours.reduce((sum, t) => sum + t.reviewCount, 0);
    const ratingSum = tours.reduce((sum, t) => sum + (t.avgRating ?? 0) * t.reviewCount, 0);
    return {
      host: first.host,
      location: first.location,
      firstProgramId: first.id,
      tourCount: tours.length,
      tags: [...new Set(tours.flatMap((t) => t.tags))],
      fromPriceEur: cheapest.priceEur,
      priceMode: cheapest.priceMode,
      nextSlot: slots.reduce<SlotView | null>((a, b) => (!a || b.startsAt < a.startsAt ? b : a), null),
      badges: {
        ...first.badges,
        featured: tours.some((t) => t.badges.featured),
      },
      avgRating: reviewCount ? round1(ratingSum / reviewCount) : null,
      reviewCount,
    };
  });
}

export type SearchInput = {
  where?: string;
  date?: string;
  people: number;
  tags: Tag[];
};
export type SearchResult = {
  /** After the where filter, featured first. */
  guides: GuideCard[];
  /** Every location with bookable tours, with the free hosts there before the where filter. Sorted by name. */
  places: { location: LocationView; guides: number }[];
  /** Free hosts anywhere. */
  total: number;
  /** Free hosts per interest, without the interest filter. */
  tagCounts: Record<Tag, number>;
  /** The chosen location, or null when where is empty or unknown. */
  where: LocationView | null;
};

const PEOPLE_DEFAULT = 2;
export const PEOPLE_MAX = 12;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** A place name from the URL or a form: one line, no control characters, at most 80 characters. */
export const placeText = (v: unknown) =>
  String([v].flat()[0] ?? "")
    .replace(/\p{Cc}+/gu, " ")
    .trim()
    .slice(0, 80);

/** URL query → SearchInput. Bad people values are clamped, past or malformed dates dropped, and tags not in tagSlugs (the categories) dropped. */
export function parseSearch(
  sp: Record<string, string | string[] | undefined>,
  today: string,
  tagSlugs: readonly string[] = [],
): SearchInput {
  const people = Number.parseInt(first(sp.people) ?? "", 10);
  const date = first(sp.date);
  return {
    where: first(sp.where) || undefined,
    // A real calendar day: the search service rejects "2026-02-30".
    date: date && slotFilterError({ date }) === null && date >= today ? date : undefined,
    people: Number.isNaN(people) ? PEOPLE_DEFAULT : Math.min(PEOPLE_MAX, Math.max(1, people)),
    tags: [...new Set((first(sp.tags) ?? "").split(",").filter((t) => tagSlugs.includes(t)))],
  };
}

/** "/?where=novi-sad&people=2…" with the patch applied. Empty values are left out. */
export function searchHref(s: SearchInput, patch: Partial<SearchInput> = {}): string {
  const n = { ...s, ...patch };
  const q = new URLSearchParams();
  if (n.where) q.set("where", n.where);
  if (n.date) q.set("date", n.date);
  q.set("people", String(n.people));
  if (n.tags.length) q.set("tags", n.tags.join(","));
  return `/?${q}`;
}

const distinctHosts = (cards: ProgramCardView[]) => new Set(cards.map((c) => c.host.id)).size;
const flat = (r: { featured: ProgramCardView[]; organic: ProgramCardView[] }) => [...r.featured, ...r.organic];

/** tagSlugs: the categories to count free locals for (the bubbles). */
export async function searchGuides(input: SearchInput, tagSlugs: readonly string[] = []): Promise<SearchResult> {
  // The backend keeps tours with a time free for the whole group (on the chosen day); nextSlot is that time.
  const free = { date: input.date, guests: input.people };
  const [all, freeAll, freeTagged] = await Promise.all([
    // Unfiltered, so every place stays listed even when nobody there is free.
    searchPrograms({ kind: "BOTH", tags: [] }).then(flat),
    searchPrograms({ kind: "BOTH", tags: [], ...free }).then(flat),
    input.tags.length ? searchPrograms({ kind: "BOTH", tags: input.tags, ...free }).then(flat) : null,
  ]).then(([a, f, t]) => [a, f, t ?? f]);

  const locations = new Map(all.map((c) => [c.location.slug, c.location]));
  const where = (input.where && locations.get(input.where)) || null;
  const inWhere = (c: ProgramCardView) => !where || c.location.slug === where.slug;

  return {
    guides: groupByGuide(freeTagged.filter(inWhere)),
    places: [...locations.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((location) => ({
        location,
        guides: distinctHosts(freeTagged.filter((c) => c.location.slug === location.slug)),
      })),
    total: distinctHosts(freeTagged),
    // Counted inside the chosen place too, so a bubble never promises hosts the list will not show.
    tagCounts: Object.fromEntries(tagSlugs.map((t) => [t, distinctHosts(freeAll.filter((c) => inWhere(c) && c.tags.includes(t)))])),
    where,
  };
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Locals whose bio names the place ("baker from Karlovci") first; the order is kept otherwise. */
export function mentionsFirst<T extends { bio: string }>(locals: T[], placeName: string | undefined): T[] {
  const words = fold(placeName ?? "")
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const names = (l: T) => Number(words.some((w) => fold(l.bio).includes(w)));
  return [...locals].sort((a, b) => names(b) - names(a));
}

export type Local = GuideCard & {
  bio: string;
  languages: string[];
  shared: RootsLang[];
};

/** "Find my family's village": free locals around the typed place, those who share a language first. */
export async function findLocals(input: { place: string; languages: RootsLang[]; date?: string; people: number }) {
  const place = findPlace(input.place);
  const found = await searchGuides({
    where: place?.area,
    date: input.date,
    people: input.people,
    tags: [],
  });
  // searchGuides drops a place nobody lists a tour in and then returns everyone: those locals are not near the village.
  const guides = place && !found.where ? [] : found.guides;
  // shortcut: N+1 queries (one getProgram per host) for languages and bio, replace when search cards carry them
  const withHost = await Promise.all(
    guides.map(async (g) => {
      const host = (await getProgram(g.firstProgramId))?.host;
      return { ...g, bio: host?.bio ?? "", languages: host?.languages ?? [] };
    }),
  );
  // rankLocals sorts stably, so among equal language matches those who name the place stay first.
  return { place, locals: rankLocals(mentionsFirst(withHost, place?.name), input.languages) as Local[] };
}

/** What a visitor may see of a tour: no route, no meeting point. */
export type PublicProgram = Omit<ProgramDetailView, "stops" | "meetingPoint">;
export function toPublicProgram(p: ProgramDetailView): PublicProgram {
  const { stops, meetingPoint, ...rest } = p; // eslint-disable-line @typescript-eslint/no-unused-vars -- dropped on purpose
  return rest;
}

export type GuidePage = {
  program: PublicProgram;
  otherTours: ProgramCardView[];
  /** Tourist reviews of all the host's tours. */
  reviews: ReviewView[];
  avgRating: number | null;
};

/** The host page around one tour. null when the tour does not exist or cannot be shown. */
export async function getGuidePage(programId: string): Promise<GuidePage | null> {
  const p = await getProgram(programId);
  if (!p) return null;
  const otherTours = flat(await searchPrograms({ kind: "BOTH", tags: [] })).filter((c) => c.host.id === p.host.id && c.id !== p.id);
  // shortcut: getProgram per other tour also counts a view on each, replace with the backend's "all reviews of a host" query
  const others = await Promise.all(otherTours.map((c) => getProgram(c.id)));
  const reviews = [...p.reviews, ...others.flatMap((o) => o?.reviews ?? [])];
  return {
    program: toPublicProgram(p),
    otherTours,
    reviews,
    avgRating: reviews.length ? round1(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : null,
  };
}

/**
 * Where the pin goes for an agreed meeting. Call it only for a CONFIRMED booking: before that the place is private.
 * shortcut: the meeting point needs its own coordinates (a backend field); until then the first stop, where the route starts.
 */
export async function meetingSpot(programId: string): Promise<{ lat: number; lng: number } | null> {
  return prisma.stop.findFirst({ where: { programId }, orderBy: [{ order: "asc" }, { id: "asc" }], select: { lat: true, lng: true } });
}
