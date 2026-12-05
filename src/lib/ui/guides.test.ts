import { describe, expect, it } from "vitest";
import type { ProgramCardView, ProgramDetailView } from "@/lib/views";
import { groupByGuide, parseSearch, searchHref, toPublicProgram } from "./guides";

const card = (id: string, hostId: string, over: Partial<ProgramCardView> = {}): ProgramCardView => ({
  id,
  title: `Tour ${id}`,
  photoUrl: null,
  host: { id: hostId, name: `Host ${hostId}`, photoUrl: null },
  location: { id: "l1", slug: "novi-sad", name: "Novi Sad", kind: "CITY" },
  tags: ["food"],
  priceEur: 20,
  priceMode: "PER_PERSON",
  groupType: "OPEN",
  maxGuests: 6,
  durationMinutes: 120,
  nextSlot: null,
  badges: { verifiedSince: null, licensedGuide: false, featured: false },
  avgRating: null,
  reviewCount: 0,
  ...over,
});

describe("groupByGuide", () => {
  it("merges two tours of one host into one card", () => {
    const [g, ...rest] = groupByGuide([
      card("p1", "h1", { priceEur: 25, avgRating: 4, reviewCount: 1, tags: ["food", "wine"] }),
      card("p2", "h1", { priceEur: 15, priceMode: "PER_GROUP", avgRating: 5, reviewCount: 3, tags: ["wine", "history"] }),
    ]);
    expect(rest).toHaveLength(0);
    expect(g.tourCount).toBe(2);
    expect(g.firstProgramId).toBe("p1");
    expect(g.fromPriceEur).toBe(15);
    expect(g.priceMode).toBe("PER_GROUP");
    expect(g.reviewCount).toBe(4);
    expect(g.avgRating).toBe(4.8);
    expect(g.tags).toEqual(["food", "wine", "history"]);
  });

  it("is featured when any of the host's tours is", () => {
    const [g] = groupByGuide([
      card("p1", "h1"),
      card("p2", "h1", { badges: { verifiedSince: 2016, licensedGuide: false, featured: true } }),
    ]);
    expect(g.badges.featured).toBe(true);
  });

  it("keeps the input order of hosts", () => {
    const ids = groupByGuide([card("p1", "h2"), card("p2", "h1"), card("p3", "h2")]).map((g) => g.host.id);
    expect(ids).toEqual(["h2", "h1"]);
  });

  it("has no rating without reviews", () => {
    expect(groupByGuide([card("p1", "h1")])[0].avgRating).toBeNull();
  });

  it("takes the earliest next slot", () => {
    const slot = (id: string, startsAt: string) => ({ id, startsAt, endsAt: startsAt, spotsLeft: 3 });
    const [g] = groupByGuide([
      card("p1", "h1", { nextSlot: slot("s1", "2026-12-13T10:00:00.000Z") }),
      card("p2", "h1", { nextSlot: slot("s2", "2026-12-12T10:00:00.000Z") }),
      card("p3", "h1"),
    ]);
    expect(g.nextSlot?.id).toBe("s2");
  });
});

describe("parseSearch", () => {
  const today = "2026-12-05";
  it("defaults to 2 people and nothing else", () => {
    expect(parseSearch({}, today)).toEqual({ where: undefined, date: undefined, people: 2, tags: [] });
  });
  it("clamps people, drops unknown tags and past dates", () => {
    expect(parseSearch({ people: "40", tags: "food,nope,wine,food", date: "2026-12-04" }, today, ["food", "wine", "sport"])).toEqual({
      where: undefined,
      date: undefined,
      people: 12,
      tags: ["food", "wine"],
    });
    expect(parseSearch({ people: "0", date: "2026-12-05", where: "novi-sad" }, today)).toMatchObject({
      people: 1,
      date: "2026-12-05",
      where: "novi-sad",
    });
    expect(parseSearch({ people: "abc", date: "12/12/2026" }, today)).toMatchObject({ people: 2, date: undefined });
  });
});

describe("searchHref", () => {
  it("keeps the search and applies the patch", () => {
    const s = { where: "novi-sad", date: "2026-12-12", people: 3, tags: ["food" as const] };
    expect(searchHref(s, { where: undefined, tags: [] })).toBe("/?date=2026-12-12&people=3");
    expect(searchHref(s)).toBe("/?where=novi-sad&date=2026-12-12&people=3&tags=food");
  });
});

describe("toPublicProgram", () => {
  it("drops the route and the meeting point, keeps the rest", () => {
    const base = card("p1", "h1");
    const detail: ProgramDetailView = {
      ...base,
      host: { ...base.host, bio: "Hi.", languages: ["English"], isFounder: false, licensedGuide: false, verifiedSince: null, noShows: 0, tagline: "", profile: [], photos: [] },
      description: "A walk.",
      meetingPoint: "Secret corner",
      stops: [{ id: "s1", order: 1, name: "Secret stop", lat: 45, lng: 19, note: null }],
      reviews: [],
      slots: [],
    };
    const r = toPublicProgram(detail);
    expect("stops" in r).toBe(false);
    expect("meetingPoint" in r).toBe(false);
    const { stops, meetingPoint, ...rest } = detail;
    void stops;
    void meetingPoint;
    expect(r).toEqual(rest);
  });
});

describe("andList", () => {
  it("joins names the way people write them", async () => {
    const { andList } = await import("@/components/tourist/languages");
    expect(andList([])).toBe("");
    expect(andList(["Hungarian"])).toBe("Hungarian");
    expect(andList(["Hungarian", "English"])).toBe("Hungarian and English");
    expect(andList(["Hungarian", "English", "Serbian"])).toBe("Hungarian, English and Serbian");
  });
});

describe("mentionsFirst", () => {
  it("puts locals whose bio names the place first, keeping the order otherwise", async () => {
    const { mentionsFirst } = await import("./guides");
    const l = [{ bio: "Guide at the fortress" }, { bio: "Baker from Karlovci" }, { bio: "Winemaker" }];
    expect(mentionsFirst(l, "Sremski Karlovci").map((x) => x.bio)).toEqual(["Baker from Karlovci", "Guide at the fortress", "Winemaker"]);
    expect(mentionsFirst(l, "Kać")).toEqual(l);
    expect(mentionsFirst(l, undefined)).toEqual(l);
  });
});

describe("parseSearch dates", () => {
  it("drops days that are not on the calendar", async () => {
    const { parseSearch } = await import("./guides");
    expect(parseSearch({ date: "2027-02-30" }, "2026-12-05").date).toBeUndefined();
    expect(parseSearch({ date: "2027-02-28" }, "2026-12-05").date).toBe("2027-02-28");
  });
});

describe("placeText", () => {
  it("keeps one clean line of at most 80 characters", async () => {
    const { placeText } = await import("./guides");
    expect(placeText(["  Kar\u0000ló\nca ", "x"])).toBe("Kar ló ca");
    expect(placeText(undefined)).toBe("");
    expect(placeText("a".repeat(100))).toHaveLength(80);
  });
});
