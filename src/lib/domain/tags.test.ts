import { describe, it, expect } from "vitest";
import { isTag, TAGS } from "@/lib/domain/tags";

describe("tags", () => {
  it("lists the eight supported tags in order", () => {
    expect(TAGS).toEqual([
      "food", "nightlife", "history", "nature", "hidden-gems", "art-music", "wine", "sport",
    ]);
  });

  it("checks exact tag membership", () => {
    expect(isTag("food")).toBe(true);
    expect(isTag("pizza")).toBe(false);
    expect(isTag("Food")).toBe(false);
  });
});
