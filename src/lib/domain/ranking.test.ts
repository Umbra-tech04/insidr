import { describe, it, expect } from "vitest";
import { organicScore, rankPrograms, type RankInput } from "@/lib/domain/ranking";

function program(id: string, overrides: Partial<Omit<RankInput, "id">> = {}): RankInput {
  return { id, tags: ["food"], plan: "STANDARD", verified: false, avgRating: null, ...overrides };
}

describe("organicScore", () => {
  it("adds distinct tag matches, verification, and average rating", () => {
    const verified = program("verified", { tags: ["food", "wine"], verified: true, avgRating: 4.5 });

    expect(organicScore(verified, ["food", "wine"])).toBe(12.5);
    expect(organicScore(verified, [])).toBe(6.5);
    expect(organicScore(program("repeated", { tags: ["food", "food"] }), ["food", "food"])).toBe(3);
  });
});

describe("rankPrograms", () => {
  it("features the two highest scoring matching PRO programs", () => {
    const overflow = program("overflow", { plan: "PRO" });
    const second = program("second", { plan: "PRO", avgRating: 4 });
    const standard = program("standard", { verified: true, avgRating: 5 });
    const first = program("first", { plan: "PRO", avgRating: 5 });

    const { featured, organic } = rankPrograms([overflow, second, standard, first], ["food"]);

    expect(featured).toEqual([first, second]);
    expect(organic).toEqual([standard, overflow]);
    expect(new Set([...featured, ...organic].map(({ id }) => id)).size).toBe(4);
  });

  it("deduplicates before filtering and keeps the first occurrence", () => {
    const unmatched = program("unmatched", { tags: ["wine"], plan: "PRO" });
    const first = program("repeated");
    const items = [unmatched, first, program("unmatched"), program("repeated", { plan: "PRO" })];

    expect(rankPrograms(items, ["food"])).toEqual({ featured: [], organic: [first] });
    expect(rankPrograms(items, [])).toEqual({ featured: [unmatched], organic: [first] });
  });

  it("treats every program as matching when no tag is selected and still features the top two PRO programs", () => {
    const low = program("low", { tags: ["wine"], plan: "PRO", avgRating: 1 });
    const standard = program("standard", { tags: ["history"], avgRating: 4 });
    const high = program("high", { tags: ["nature"], plan: "PRO", verified: true, avgRating: 4 });
    const mid = program("mid", { tags: ["sport"], plan: "PRO", avgRating: 3 });

    const { featured, organic } = rankPrograms([low, standard, high, mid], []);

    expect(featured).toEqual([high, mid]);
    expect(organic).toEqual([standard, low]);
    const ids = [...featured, ...organic].map(({ id }) => id).sort();
    expect(ids).toEqual(["high", "low", "mid", "standard"]);
  });

  it("preserves ties across the featured cutoff and in organic results without mutating inputs", () => {
    const standard = program("standard");
    const firstPro = program("first-pro", { plan: "PRO" });
    const secondPro = program("second-pro", { plan: "PRO" });
    const thirdPro = program("third-pro", { plan: "PRO" });
    const higherStandard = program("higher-standard", { tags: ["food", "wine"] });
    const items = [standard, firstPro, secondPro, thirdPro, higherStandard];
    const selected: RankInput["tags"] = ["wine", "food", "food"];

    for (const item of items) {
      Object.freeze(item.tags);
      Object.freeze(item);
    }
    Object.freeze(items);
    Object.freeze(selected);

    const { featured, organic } = rankPrograms(items, selected);

    expect(featured).toEqual([firstPro, secondPro]);
    expect(organic).toEqual([higherStandard, standard, thirdPro]);
    expect(featured[0]).toBe(firstPro);
    expect(organic[0]).toBe(higherStandard);
  });
});
