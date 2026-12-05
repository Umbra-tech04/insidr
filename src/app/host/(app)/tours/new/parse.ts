import { roundEur } from "@/lib/domain/pricing";
import type { ProgramInput, StopInput } from "@/lib/ui/pending";

const MAX_STOPS = 20;

/** Reads the route editor's hidden JSON field defensively: it comes from the browser. Null if anything is off. */
export function parseStops(json: string): StopInput[] | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!Array.isArray(raw) || raw.length > MAX_STOPS) return null;
  const stops: StopInput[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) return null;
    const { name, lat, lng, note } = item as Record<string, unknown>;
    if (typeof name !== "string" || typeof lat !== "number" || typeof lng !== "number") return null;
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 80) return null;
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) return null;
    const cleanNote = typeof note === "string" && note.trim() ? note.trim().slice(0, 300) : null;
    stops.push({ name: trimmed, lat, lng, note: cleanNote });
  }
  return stops;
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function int(form: FormData, key: string, min: number, max: number): number | null {
  const n = Number(text(form, key));
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** Validates the new-tour form on the server. locationIds: the places this host may use; categories: the slugs that exist now. */
export function parseProgram(form: FormData, locationIds: string[], categories: string[]): { input: ProgramInput } | { error: string } {
  const title = text(form, "title");
  const description = text(form, "description");
  const meetingPoint = text(form, "meetingPoint");
  if (!title || title.length > 100) return { error: "Give the tour a title (up to 100 characters)." };
  if (!description || description.length > 3000) return { error: "Say what happens on the tour (up to 3000 characters)." };
  const locationId = text(form, "locationId");
  if (!locationIds.includes(locationId)) return { error: "Pick one of your places." };
  const rawTags = form.getAll("tags").map(String);
  if (rawTags.length === 0 || !rawTags.every((t) => categories.includes(t))) return { error: "Pick at least one interest." };
  const priceEur = roundEur(Number(text(form, "priceEur")));
  if (!(priceEur > 0 && priceEur <= 10_000)) return { error: "Enter a price in euros, for example 25." };
  const priceMode = text(form, "priceMode");
  if (priceMode !== "PER_PERSON" && priceMode !== "PER_GROUP") return { error: "Say whether the price is per person or per group." };
  const groupType = text(form, "groupType");
  if (groupType !== "PRIVATE" && groupType !== "OPEN") return { error: "Pick private or open group." };
  const maxGuests = int(form, "maxGuests", 1, 30);
  if (maxGuests === null) return { error: "Most guests must be a whole number from 1 to 30." };
  const durationMinutes = int(form, "durationMinutes", 15, 600);
  if (durationMinutes === null) return { error: "Length must be a whole number of minutes from 15 to 600." };
  if (!meetingPoint || meetingPoint.length > 200) return { error: "Say where you meet your guests." };
  const stops = parseStops(text(form, "stops") || "[]");
  if (stops === null) return { error: "The route could not be read. Each stop needs a name; at most 20 stops." };
  return {
    input: {
      title,
      description,
      locationId,
      tags: [...new Set(rawTags)],
      priceEur,
      priceMode,
      groupType,
      maxGuests,
      durationMinutes,
      meetingPoint,
      stops,
    },
  };
}
