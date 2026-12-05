import { describe, expect, it } from "vitest";
import { formLanguages, languageName } from "./languages";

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
