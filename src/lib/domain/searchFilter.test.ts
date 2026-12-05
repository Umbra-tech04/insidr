import { describe, expect, it } from "vitest";
import { appDay, matchesSlotFilter, slotFilterError } from "./searchFilter";

describe("slot search filters", () => {
  const beforeMidnight = "2027-03-28T21:30:00Z";
  const afterMidnight = "2027-03-28T22:30:00Z";

  it("formats the Belgrade start day across midnight during daylight saving time", () => {
    expect(appDay(new Date(beforeMidnight))).toBe("2027-03-28");
    expect(appDay(new Date(afterMidnight))).toBe("2027-03-29");
  });

  it("formats the Belgrade start day across midnight in winter time (UTC+1)", () => {
    expect(appDay(new Date("2026-12-08T22:30:00Z"))).toBe("2026-12-08");
    expect(appDay(new Date("2026-12-08T23:30:00Z"))).toBe("2026-12-09");
  });

  it("accepts an omitted date, a real leap day, and positive integer guest counts", () => {
    expect(slotFilterError({ date: undefined, guests: undefined })).toBeNull();
    expect(slotFilterError({ date: "2028-02-29", guests: 1 })).toBeNull();
    expect(slotFilterError({ guests: Number.MAX_SAFE_INTEGER })).toBeNull();
  });

  it.each(["", "2026-2-03", "2026-02-03\n", "2026-02-30", "2027-02-29", "2026-13-01"])(
    "rejects invalid date %j",
    (date) => {
      expect(slotFilterError({ date })).toEqual(expect.any(String));
    },
  );

  it.each([0, -1, 1.5, NaN, Infinity])("rejects invalid guest count %s", (guests) => {
    expect(slotFilterError({ guests })).toEqual(expect.any(String));
  });

  it("requires both filters to match the same slot and accepts exact capacity", () => {
    const slot = { startsAt: beforeMidnight, spotsLeft: 3 };
    expect(matchesSlotFilter(slot, {})).toBe(true);
    expect(matchesSlotFilter(slot, { date: "2027-03-28", guests: 3 })).toBe(true);
    expect(matchesSlotFilter(slot, { date: "2027-03-29", guests: 3 })).toBe(false);
    expect(matchesSlotFilter(slot, { date: "2027-03-28", guests: 4 })).toBe(false);
    expect(matchesSlotFilter({ ...slot, startsAt: new Date(afterMidnight) }, { date: "2027-03-29" })).toBe(true);
  });
});
