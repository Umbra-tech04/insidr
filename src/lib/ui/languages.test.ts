import { describe, expect, it } from "vitest";
import { formLanguages } from "./languages";

describe("formLanguages", () => {
  it("keeps known codes once and drops the rest", () => {
    const form = new FormData();
    for (const v of ["hu", "en", "hu", "xx", "<script>"]) form.append("languages", v);
    expect(formLanguages(form)).toEqual(["hu", "en"]);
  });
});
