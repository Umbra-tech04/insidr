import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORY_PHOTO_CREDITS } from "./categoryPhotoCredits";

describe("CATEGORY_PHOTO_CREDITS", () => {
  it("credits every photo in public/categories, and only those", () => {
    const files = readdirSync(path.join(process.cwd(), "public", "categories")).map((f) => `/categories/${f}`);
    expect(CATEGORY_PHOTO_CREDITS.map((c) => c.file).sort()).toEqual(files.sort());
  });

  it("uses only licences that allow reuse", () => {
    for (const c of CATEGORY_PHOTO_CREDITS) expect(c.licence).toMatch(/^(CC0|CC BY(-SA)? \d\.\d)$/);
  });
});
