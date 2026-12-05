import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { formLanguages, languageFlag, languageName, LANGUAGES } from "./languages";

describe("formLanguages", () => {
  it("keeps known codes once and drops the rest", () => {
    const form = new FormData();
    for (const v of ["hu", "hr", "hu", "xx", "<script>"]) form.append("languages", v);
    expect(formLanguages(form)).toEqual(["hu", "hr"]);
  });
});

describe("languageName", () => {
  it("names known codes and leaves others as written", () => {
    expect(languageName("ja")).toBe("Japanese");
    expect(languageName("xx")).toBe("xx");
  });
});

describe("languageFlag", () => {
  it("maps every language to a flag file that exists, or to null", () => {
    for (const code of Object.keys(LANGUAGES)) {
      const flag = languageFlag(code);
      if (flag !== null) expect(existsSync(path.join("public", flag)), `${code} → ${flag}`).toBe(true);
    }
    expect(languageFlag("en")).toBe("/flags/gb.svg");
    expect(languageFlag("ar")).toBeNull();
    expect(languageFlag("xx")).toBeNull();
  });
});
