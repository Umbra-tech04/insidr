import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@/lib/ui/languages";
import { ROOTS_LANGUAGES } from "@/lib/ui/roots";
import {
  buildProfile,
  HOST_LANGUAGES,
  hostPhotos,
  parseStoredAnswers,
  PROFILE_QUESTIONS,
  validateLanguages,
  validateProfile,
} from "./profile";

describe("validateLanguages", () => {
  it("accepts exactly the codes the language picker offers", () => {
    expect(HOST_LANGUAGES).toEqual(Object.keys(LANGUAGES));
    expect(validateLanguages(Object.keys(LANGUAGES))).toEqual(HOST_LANGUAGES);
  });

  it("includes every language the family-village (roots) feature offers", () => {
    expect(HOST_LANGUAGES).toEqual(expect.arrayContaining(Object.keys(ROOTS_LANGUAGES)));
  });

  it("accepts known codes and keeps their order", () => {
    expect(validateLanguages(["sr", "hu", "en"])).toEqual(["sr", "hu", "en"]);
    expect(validateLanguages(["hu", "hr", "ja"])).toEqual(["hu", "hr", "ja"]);
  });

  it("drops repeated codes and keeps the first position", () => {
    expect(validateLanguages(["en", "hu", "en", "sr", "hu"])).toEqual(["en", "hu", "sr"]);
  });

  it.each(["xx", "<script>", "HU", "", "toString", "__proto__", "constructor"])("rejects the unknown code %j", (code) => {
    expect(() => validateLanguages(["hu", code])).toThrow(`Unknown language "${code}". Pick a language from the list.`);
  });

  it("shortens a long unknown value in the error", () => {
    expect(() => validateLanguages(["x".repeat(500)])).toThrow(`Unknown language "${"x".repeat(20)}…". Pick a language from the list.`);
  });

  it("rejects an empty list", () => {
    expect(() => validateLanguages([])).toThrow(/at least one language/i);
  });
});

const emptyProfile = { tagline: "", answers: [], photoUrls: [] };

describe("validateProfile", () => {
  it("accepts a 120-character tagline and rejects 121 characters", () => {
    const tagline = "a".repeat(120);
    expect(validateProfile({ ...emptyProfile, tagline }).tagline).toBe(tagline);
    expect(() => validateProfile({ ...emptyProfile, tagline: `${tagline}a` })).toThrow(/tagline.*120/i);
  });

  it("accepts a 300-character answer and rejects 301 characters", () => {
    const answer = "a".repeat(300);
    expect(validateProfile({ ...emptyProfile, answers: [answer] }).answers[0]).toBe(answer);
    expect(() => validateProfile({ ...emptyProfile, answers: [`${answer}a`] })).toThrow(/answer.*300/i);
  });

  it("accepts six photos and rejects seven", () => {
    const photoUrls = Array.from({ length: 6 }, (_, i) => `/uploads/${i}.jpg`);
    expect(validateProfile({ ...emptyProfile, photoUrls }).photoUrls).toEqual(photoUrls);
    expect(() => validateProfile({ ...emptyProfile, photoUrls: [...photoUrls, "/uploads/extra.jpg"] }))
      .toThrow(/photo.*6/i);
  });

  it.each([
    "",
    "  ",
    "https://",
    "https:example.com/photo.jpg",
    "ftp://example.com/photo.jpg",
    "//example.com/photo.jpg",
    "/other/photo.jpg",
    "/uploads/../photo.jpg",
    "/uploads/%2e%2e/photo.jpg",
    "/uploads/folder\\photo.jpg",
    "/uploads/folder%5cphoto.jpg",
    "https://example.com\\photo.jpg",
    "/uploads/.\t./photo.jpg",
    "/uploads/.\n./photo.jpg",
    "/uploads/a/.\r./../photo.jpg",
    "/uploads/a b.jpg",
    "https://example.com/a\tb.jpg",
    "/uploads/..",
    "/uploads/",
  ])("rejects invalid photo URL %j", (url) => {
    expect(() => validateProfile({ ...emptyProfile, photoUrls: [url] })).toThrow(/photo.*url/i);
  });

  it.each(["/uploads/photo..jpg", "/uploads/a/b.jpg", "/uploads/photo.jpg?v=2"])(
    "accepts upload path %j that stays under the uploads folder",
    (url) => {
      expect(validateProfile({ ...emptyProfile, photoUrls: [url] }).photoUrls).toEqual([url]);
    },
  );

  it.each(["/hosts/mila-kovacevic/1.jpg", "/hosts/eva-molnar/3.jpg?v=2"])(
    "accepts seeded host photo path %j",
    (url) => {
      expect(validateProfile({ ...emptyProfile, photoUrls: [url] }).photoUrls).toEqual([url]);
    },
  );

  it.each([
    "/hosts/../photo.jpg",
    "/hosts/%2e%2e/photo.jpg",
    "/hosts/a/../../photo.jpg",
    "/hosts/folder\\photo.jpg",
    "/hosts/folder%5cphoto.jpg",
    "/hosts/.\t./photo.jpg",
    "/hosts/.\n./photo.jpg",
    "/hosts/a b.jpg",
    "/hosts/..",
    "/hosts/",
    "/hosts/../uploads/photo.jpg",
    "/uploads/../hosts/photo.jpg",
  ])("rejects host photo path %j that leaves its folder or hides characters", (url) => {
    expect(() => validateProfile({ ...emptyProfile, photoUrls: [url] })).toThrow(/photo.*url/i);
  });

  it("names both local folders in the error message", () => {
    expect(() => validateProfile({ ...emptyProfile, photoUrls: ["/other/photo.jpg"] }))
      .toThrow(/\/uploads\/ or \/hosts\//);
  });

  it("rejects duplicate URLs after trimming", () => {
    expect(() => validateProfile({ ...emptyProfile, photoUrls: ["/uploads/one.jpg", " /uploads/one.jpg "] }))
      .toThrow(/duplicate/i);
  });

  it("rejects more answers than questions", () => {
    const answers = Array.from({ length: PROFILE_QUESTIONS.length + 1 }, () => "");
    expect(() => validateProfile({ ...emptyProfile, answers })).toThrow(/answer.*3/i);
  });

  it.each([
    { tagline: 12 },
    { answers: "answer" },
    { answers: [12] },
    { photoUrls: "/uploads/one.jpg" },
    { photoUrls: [null] },
  ])("rejects non-string values and non-array collections in %j", (input) => {
    expect(() => validateProfile({ ...emptyProfile, ...input })).toThrow(/string|array/i);
  });

  it("trims fields, pads missing answers and keeps photo order", () => {
    expect(validateProfile({
      tagline: " The river at dawn. ",
      answers: [" Quiet paths. ", "  "],
      photoUrls: [" https://example.com/river.jpg ", " /uploads/market.jpg ", " http://example.com/square.jpg "],
    })).toEqual({
      tagline: "The river at dawn.",
      answers: ["Quiet paths.", "", ""],
      photoUrls: ["https://example.com/river.jpg", "/uploads/market.jpg", "http://example.com/square.jpg"],
    });
    expect(validateProfile(emptyProfile).answers).toEqual(["", "", ""]);
  });
});

describe("stored profile data", () => {
  it.each(["{", "null", "{}", "[]"])("returns blank answers for %j", (stored) => {
    expect(parseStoredAnswers(stored)).toEqual(["", "", ""]);
  });

  it("pads short arrays, truncates long arrays and preserves answer positions", () => {
    expect(parseStoredAnswers('[" First "]')).toEqual([" First ", "", ""]);
    expect(parseStoredAnswers('["first", 42, "third", "extra"]')).toEqual(["first", "", "third"]);
  });

  it("builds question-and-answer pairs in the fixed order", () => {
    expect(buildProfile(["first", "", "third"])).toEqual([
      { question: "What do you love most about your town?", answer: "first" },
      { question: "A place only locals know?", answer: "" },
      { question: "What will guests remember?", answer: "third" },
    ]);
  });

  it("uses ordered gallery rows or falls back to the legacy photo", () => {
    const legacyPhoto = "/hosts/milena.jpg";
    const photos = [{ url: "/uploads/river.jpg" }, { url: "/uploads/market.jpg" }];
    expect(hostPhotos(photos, legacyPhoto)).toEqual(photos.map(({ url }) => url));
    expect(hostPhotos([], legacyPhoto)).toEqual([legacyPhoto]);
    expect(hostPhotos([], null)).toEqual([]);
  });
});
