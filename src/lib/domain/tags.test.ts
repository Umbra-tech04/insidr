import { describe, it, expect } from "vitest";
import { categorySlug, isCategoryPhoto, isTag, TAGS } from "@/lib/domain/tags";

describe("tags", () => {
  it("lists the nine supported tags in order", () => {
    expect(TAGS).toEqual([
      "food", "nightlife", "history", "nature", "hidden-gems", "art-music", "wine", "sport", "family-roots",
    ]);
  });

  it("checks exact tag membership", () => {
    expect(isTag("food")).toBe(true);
    expect(isTag("pizza")).toBe(false);
    expect(isTag("Food")).toBe(false);
  });

  it("makes a slug from a category name", () => {
    expect(categorySlug("  Arts & Crafts ")).toBe("arts-crafts");
    expect(categorySlug("Kávé és rétes")).toBe("kave-es-retes");
    expect(categorySlug("food,wine")).toBe("food-wine");
    expect(categorySlug("!!!")).toBe("");
  });

  it("accepts only our own image files as a category photo", () => {
    expect(isCategoryPhoto("/categories/hidden-gems.jpg")).toBe(true);
    expect(isCategoryPhoto("/uploads/categories/0b1c-22.webp")).toBe(true);
    expect(isCategoryPhoto("/uploads/../.env")).toBe(false);
    expect(isCategoryPhoto("/hosts/a/1.jpg")).toBe(false);
    expect(isCategoryPhoto("https://example.com/a.jpg")).toBe(false);
    expect(isCategoryPhoto("/categories/a.svg")).toBe(false);
  });
});
