import { describe, expect, it } from "vitest";
import { parseProgram, parseStops } from "./parse";

const CATEGORIES = ["food", "nightlife", "history"];
const stop = (over: object = {}) => ({ name: "Liberty Square", lat: 45.2551, lng: 19.8452, note: null, ...over });

describe("parseStops", () => {
  it("accepts a valid list and trims names", () => {
    const stops = parseStops(JSON.stringify([stop(), stop({ name: "  Fortress ", note: "Bring water" })]));
    expect(stops).toEqual([stop(), stop({ name: "Fortress", note: "Bring water" })]);
  });

  it("accepts an empty list", () => {
    expect(parseStops("[]")).toEqual([]);
  });

  it.each([
    ["not JSON", "{oops"],
    ["not an array", JSON.stringify(stop())],
    ["21 stops", JSON.stringify(Array.from({ length: 21 }, () => stop()))],
    ["a latitude out of range", JSON.stringify([stop({ lat: 91 })])],
    ["a longitude out of range", JSON.stringify([stop({ lng: -181 })])],
    ["a coordinate that is not a number", JSON.stringify([stop({ lat: "45" })])],
    ["an empty name", JSON.stringify([stop({ name: "   " })])],
    ["an 81-character name", JSON.stringify([stop({ name: "x".repeat(81) })])],
    ["a non-object item", JSON.stringify([null])],
  ])("rejects %s", (_, json) => {
    expect(parseStops(json)).toBeNull();
  });
});

describe("parseProgram", () => {
  const form = (over: Record<string, string | string[]> = {}) => {
    const f = new FormData();
    const fields: Record<string, string | string[]> = {
      title: "Night food walk",
      description: "We eat.",
      locationId: "loc1",
      tags: ["food", "nightlife"],
      priceEur: "25",
      priceMode: "PER_PERSON",
      groupType: "OPEN",
      maxGuests: "6",
      durationMinutes: "120",
      meetingPoint: "Liberty Square",
      stops: "[]",
      ...over,
    };
    for (const [k, v] of Object.entries(fields)) for (const x of [v].flat()) f.append(k, x);
    return f;
  };

  it("reads a complete form", () => {
    const r = parseProgram(form(), ["loc1"], CATEGORIES);
    expect(r).toEqual({
      input: {
        title: "Night food walk",
        description: "We eat.",
        locationId: "loc1",
        tags: ["food", "nightlife"],
        priceEur: 25,
        priceMode: "PER_PERSON",
        groupType: "OPEN",
        maxGuests: 6,
        durationMinutes: 120,
        meetingPoint: "Liberty Square",
        stops: [],
      },
    });
  });

  it.each([
    ["a place that is not the host's", { locationId: "other" }],
    ["no interest", { tags: [] }],
    ["an unknown interest", { tags: ["bungee"] }],
    ["31 guests", { maxGuests: "31" }],
    ["a length under 15 minutes", { durationMinutes: "10" }],
    ["a zero price", { priceEur: "0" }],
    ["an empty title", { title: " " }],
    ["no meeting point", { meetingPoint: "" }],
    ["bad stops", { stops: "{}" }],
  ])("rejects %s", (_, over) => {
    expect(parseProgram(form(over), ["loc1"], CATEGORIES)).toHaveProperty("error");
  });
});
