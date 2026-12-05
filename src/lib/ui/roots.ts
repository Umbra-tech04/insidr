// "Find my family's village": a visitor with roots here asks a local for an afternoon in the family's village.
// It rides on the normal booking request: the facts travel in the request message, in a form people can read as it is.
// shortcut: the request kind lives in the message text, move it to a Booking field when the backend has one

export const ROOTS_LANGUAGES = {
  hu: "Hungarian",
  en: "English",
  sr: "Serbian",
  de: "German",
  ru: "Russian",
} as const;
export type RootsLang = keyof typeof ROOTS_LANGUAGES;
export const isRootsLang = (v: string): v is RootsLang => Object.hasOwn(ROOTS_LANGUAGES, v);

/** What we promise, in one place. Local orientation and a personal visit, nothing more. */
export const ROOTS_PROMISE =
  "A local shows you around the place and helps you find your bearings. It is a personal visit: nobody researches your family tree, and we cannot promise to find a specific house.";

export type RootsRequest = { place: string; languages: RootsLang[]; story: string };

const MARK = "Family village request";
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/** The booking message for a family-village request. */
export function composeRoots(r: RootsRequest): string {
  const languages = r.languages.map((l) => ROOTS_LANGUAGES[l]).join(", ");
  return `${MARK}\nPlace: ${oneLine(r.place)}\nLanguages: ${languages}\n\n${r.story.trim()}`;
}

/** The request inside a booking message, or null for an ordinary booking message. */
export function parseRoots(message: string): RootsRequest | null {
  const m = /^Family village request\r?\nPlace: (.*)\r?\nLanguages: (.*)\r?\n\r?\n?([\s\S]*)$/.exec(message);
  if (!m) return null;
  const byLabel = Object.fromEntries(Object.entries(ROOTS_LANGUAGES).map(([code, label]) => [label, code]));
  const languages = m[2].split(",").flatMap((l) => byLabel[l.trim()] ?? []) as RootsLang[];
  return { place: m[1].trim(), languages, story: m[3].trim() };
}

/** "hu,en,xx" → ["hu", "en"] */
export const parseLanguages = (csv: string | undefined): RootsLang[] => [
  ...new Set((csv ?? "").split(",").filter(isRootsLang)),
];

// Places we can point to, with the names families abroad still use for them. `area` is a Location slug.
const PLACES: { name: string; area: string; also: string[] }[] = [
  { name: "Novi Sad", area: "novi-sad", also: ["Újvidék", "Neusatz"] },
  { name: "Petrovaradin", area: "novi-sad", also: ["Pétervárad", "Peterwardein"] },
  { name: "Futog", area: "novi-sad", also: ["Futak"] },
  { name: "Kać", area: "novi-sad", also: ["Káty"] },
  { name: "Kisač", area: "novi-sad", also: ["Kiszács"] },
  { name: "Rumenka", area: "novi-sad", also: ["Piros"] },
  { name: "Sremski Karlovci", area: "fruska-gora-villages", also: ["Karlovci", "Karlóca", "Karlowitz"] },
  { name: "Sremska Kamenica", area: "fruska-gora-villages", also: ["Kamenica", "Kamanc"] },
  { name: "Irig", area: "fruska-gora-villages", also: ["Ürög"] },
  { name: "Beočin", area: "fruska-gora-villages", also: ["Belcsény"] },
  { name: "Vrdnik", area: "fruska-gora-villages", also: [] },
  { name: "Ledinci", area: "fruska-gora-villages", also: [] },
];
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/** The place the visitor typed, under today's name, and the area we cover it from. null when we do not know it. */
export function findPlace(typed: string): { name: string; area: string } | null {
  const t = plain(typed);
  if (!t) return null;
  const hit = PLACES.find((p) => [p.name, ...p.also].some((n) => plain(n) === t));
  return hit ? { name: hit.name, area: hit.area } : null;
}

export type PlaceOption = { value: string; label: string; area: string };

/**
 * The places a family can pick: only those whose area has at least one local (areas with guides > 0), grouped by area in the
 * order given. The label adds the old names that are not part of today's name: "Sremski Karlovci (Karlóca, Karlowitz)".
 */
export function placesWithLocals(areas: { slug: string; guides: number }[]): PlaceOption[] {
  return areas
    .filter((a) => a.guides > 0)
    .flatMap((a) =>
      PLACES.filter((p) => p.area === a.slug).map((p) => {
        const old = p.also.filter((n) => !plain(p.name).includes(plain(n)));
        return { value: p.name, label: old.length ? `${p.name} (${old.join(", ")})` : p.name, area: p.area };
      }),
    );
}

/** Locals who share a language with the family first, most shared languages first; the given order otherwise. */
export function rankLocals<T extends { languages: string[] }>(
  locals: T[],
  wanted: RootsLang[],
): (T & { shared: RootsLang[] })[] {
  return locals
    .map((l) => ({ ...l, shared: wanted.filter((w) => l.languages.includes(w)) }))
    .sort((a, b) => b.shared.length - a.shared.length);
}
