import { describe, expect, it } from "vitest";
import { composeRoots, findPlace, parseLanguages, parseRoots, placesWithLocals, rankLocals } from "./roots";

const request = {
  place: "Sremski Karlovci",
  languages: ["hu", "en"] as const,
  story: "My grandmother grew up near Sremski Karlovci.\nWe have one afternoon.",
};

describe("roots", () => {
  it("writes a message people can read, and reads it back", () => {
    const message = composeRoots({ ...request, languages: [...request.languages] });
    expect(message).toBe(
      "Family village request\nPlace: Sremski Karlovci\nLanguages: Hungarian, English\n\nMy grandmother grew up near Sremski Karlovci.\nWe have one afternoon.",
    );
    expect(parseRoots(message)).toEqual({ ...request, languages: ["hu", "en"] });
  });

  it("keeps a place typed over several lines from breaking the message", () => {
    const parsed = parseRoots(composeRoots({ place: "Irig\nLanguages: German", languages: ["sr"], story: "" }));
    expect(parsed).toEqual({ place: "Irig Languages: German", languages: ["sr"], story: "" });
  });

  it("survives Windows line ends from a textarea", () => {
    expect(parseRoots("Family village request\r\nPlace: Irig\r\nLanguages: Serbian\r\n\r\nHello")).toEqual({
      place: "Irig",
      languages: ["sr"],
      story: "Hello",
    });
  });

  it("leaves ordinary booking messages alone", () => {
    expect(parseRoots("We are two, vegetarian.")).toBeNull();
  });

  it("ignores language names that are not languages, such as constructor", () => {
    const lines = ["Family village request", "Place: Irig", "Languages: constructor, toString, Serbian, __proto__", "", "Hello"];
    const parsed = parseRoots(lines.join("\n"));
    expect(parsed?.languages).toEqual(["sr"]);
    expect(parseRoots("")).toBeNull();
  });

  it("drops unknown languages", () => {
    expect(parseLanguages("hu,xx,en,hu")).toEqual(["hu", "en"]);
    expect(parseLanguages(undefined)).toEqual([]);
  });

  it("knows a place by the name the family uses", () => {
    expect(findPlace("  karlóca ")).toEqual({ name: "Sremski Karlovci", area: "fruska-gora-villages" });
    expect(findPlace("Ujvidek")).toEqual({ name: "Novi Sad", area: "novi-sad" });
    expect(findPlace("Sremski Karlovci")).toEqual({ name: "Sremski Karlovci", area: "fruska-gora-villages" });
    expect(findPlace("Atlantis")).toBeNull();
    expect(findPlace("")).toBeNull();
  });

  it("puts locals who share a language first and keeps the rest in order", () => {
    const locals = [
      { id: "a", languages: ["en", "sr"] },
      { id: "b", languages: ["sr"] },
      { id: "c", languages: ["hu", "en", "sr"] },
    ];
    const ranked = rankLocals(locals, ["hu", "en"]);
    expect(ranked.map((l) => l.id)).toEqual(["c", "a", "b"]);
    expect(ranked[0].shared).toEqual(["hu", "en"]);
    expect(ranked[2].shared).toEqual([]);
  });
});

describe("placesWithLocals", () => {
  it("lists only places in areas with locals, grouped in the given area order", () => {
    const list = placesWithLocals([
      { slug: "fruska-gora-villages", guides: 3 },
      { slug: "novi-sad", guides: 0 },
      { slug: "subotica", guides: 2 },
    ]);
    expect(new Set(list.map((p) => p.area))).toEqual(new Set(["fruska-gora-villages"]));
    expect(list[0]).toEqual({ value: "Sremski Karlovci", label: "Sremski Karlovci", area: "fruska-gora-villages" });
    expect(list.find((p) => p.value === "Vrdnik")?.label).toBe("Vrdnik");
  });

  it("lists nothing when no area has a local", () => {
    expect(placesWithLocals([{ slug: "novi-sad", guides: 0 }])).toEqual([]);
    expect(placesWithLocals([])).toEqual([]);
  });

  it("gives values that findPlace resolves", () => {
    for (const p of placesWithLocals([{ slug: "novi-sad", guides: 1 }, { slug: "fruska-gora-villages", guides: 1 }])) {
      expect(findPlace(p.value)?.name).toBe(p.value);
    }
  });
});
