import { describe, expect, it } from "vitest";
import { normalizeOptionalPhone } from "./phone";

// Mobile examples come from libphonenumber-js. The RS fixed-line example comes from
// the upstream libphonenumber PhoneNumberMetadata.xml. Invalid cases use those samples
// with broken formatting or digits outside valid numbering patterns.
describe("normalizeOptionalPhone", () => {
  it.each([undefined, null, "", " \t\u00a0\n"])("treats %j as absent", (input) => {
    expect(normalizeOptionalPhone(input)).toEqual({ kind: "absent" });
  });

  it.each([
    ["  0601234567  ", "+381601234567"],
    ["060 123 4567", "+381601234567"],
    ["+381 60 123 4567", "+381601234567"],
    ["+36 30 123 4567", "+36301234567"],
    ["+36 1 234 5678", "+3612345678"],
    ["(060) 123-4567", "+381601234567"],
    ["(060) 123\u20114567", "+381601234567"],
    ["060/123-4567", "+381601234567"],
    ["60 1234567", "+381601234567"],
    ["(010)234-567", "+38110234567"],
    ["011 234 5678", "+381112345678"],
    ["010.234.567", "+38110234567"],
    ["+381\u00a060\u202f1234567", "+381601234567"],
    ["+1 (201) 555-0123", "+12015550123"],
    ["+1 (201) 555\u20130123", "+12015550123"],
    ["+44 7400 123456", "+447400123456"],
  ])("normalizes %s as %s", (input, value) => {
    expect(normalizeOptionalPhone(input)).toEqual({ kind: "valid", value });
  });

  it("applies the 250-character parser limit to trimmed input", () => {
    const atLimit = `060${" ".repeat(240)}1234567`;
    const overLimit = `060${" ".repeat(241)}1234567`;

    expect(normalizeOptionalPhone(` ${atLimit} `)).toEqual({ kind: "valid", value: "+381601234567" });
    expect(normalizeOptionalPhone(overLimit)).toEqual({ kind: "invalid" });
  });

  it("rejects a valid non-geographic service number", () => {
    // Fixture from libphonenumber-js isValid.test.js, bundled in its source map.
    expect(normalizeOptionalPhone("+80074454123")).toEqual({ kind: "invalid" });
  });

  it.each([
    ["a bare Serbian calling code", "381 60 1234567"],
    ["a Serbian number with an international access code", "00 381 60 1234567"],
    ["an international access code split by separators", "(0)0 44 7400 123456"],
    ["a calling code split by separators", "+3 81 60 1234567"],
    ["a trunk prefix after an international calling code", "+381 (0)60 1234567"],
    ["a number embedded in text", "Call +381 60 1234567 today"],
    ["letters inside a number", "060 A1234567"],
    ["an extension", "+381 60 1234567 x123"],
    ["an invalid calling code", "+999 60 1234567"],
    ["a Serbian landline without its trunk zero", "1234567"],
    ["a Serbian area code without its trunk zero", "11 2345678"],
    ["a Serbian premium-rate number", "0901 234 567"],
    ["an international premium-rate number", "+381 90 1234567"],
    ["a Serbian universal access number", "0700 123 456"],
    ["too few digits", "+381 60"],
    ["too many digits", "+381 60 1234567 000000"],
    ["a plausible length with an invalid mobile pattern", "+381 67 123456"],
    ["an unbalanced parenthesis", "(060 1234567"],
    ["repeated punctuation", "060--1234567"],
    ["repeated Unicode punctuation", "060\u2011\u20131234567"],
    ["a trailing separator", "060 1234567-"],
    ["a trailing en dash", "060 1234567\u2013"],
    ["multiple plus signs", "++381 60 1234567"],
    ["internal line breaks", "060\n1234567"],
    ["a zero-width character", "060\u200b1234567"],
    ["fullwidth digits", "\uff1060 1234567"],
  ])("rejects %s", (_, input) => {
    expect(normalizeOptionalPhone(input)).toEqual({ kind: "invalid" });
  });
});
