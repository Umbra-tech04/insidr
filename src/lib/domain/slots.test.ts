import { describe, it, expect } from "vitest";
import { overlapsWithBuffer, findConflict, isBookable, type Interval } from "./slots";

const d = (time: string, day = "2026-12-10") => new Date(`${day}T${time}:00+01:00`);
const iv = (s: string, e: string): Interval => ({ startsAt: d(s), endsAt: d(e) });

describe("overlapsWithBuffer", () => {
  it("returns true when the gap is smaller than the buffer", () => {
    expect(overlapsWithBuffer(iv("10:00", "12:00"), iv("12:20", "13:00"), 30)).toBe(true);
  });

  it("returns false when the gap is exactly the buffer", () => {
    expect(overlapsWithBuffer(iv("10:00", "12:00"), iv("12:30", "13:00"), 30)).toBe(false);
  });

  it("returns true on full overlap", () => {
    expect(overlapsWithBuffer(iv("10:00", "12:00"), iv("10:30", "11:30"), 30)).toBe(true);
  });

  it("is symmetric when the candidate is before the existing interval", () => {
    expect(overlapsWithBuffer(iv("12:30", "13:00"), iv("10:00", "12:10"), 30)).toBe(true);
  });

  it("is symmetric with an exact buffer gap before", () => {
    expect(overlapsWithBuffer(iv("12:30", "13:00"), iv("10:00", "12:00"), 30)).toBe(false);
  });

  it("respects a configurable buffer", () => {
    expect(overlapsWithBuffer(iv("10:00", "12:00"), iv("12:30", "13:00"), 60)).toBe(true);
  });
});

describe("findConflict", () => {
  const candidate = iv("12:00", "13:00");

  it("returns null when no existing interval conflicts", () => {
    expect(findConflict(candidate, [iv("08:00", "09:00"), iv("15:00", "16:00")], 30)).toBeNull();
  });

  it("returns null for an empty list", () => {
    expect(findConflict(candidate, [], 30)).toBeNull();
  });

  it("returns the single conflicting interval", () => {
    const conflicting = iv("13:10", "14:00");
    const existing = [iv("08:00", "09:00"), conflicting, iv("16:00", "17:00")];
    expect(findConflict(candidate, existing, 30)).toBe(conflicting);
  });

  it("returns the conflicting interval with the earliest start from an unsorted list", () => {
    const earliest = iv("11:00", "11:45");
    const existing = [iv("13:10", "14:00"), earliest, iv("12:15", "12:45")];
    expect(findConflict(candidate, existing, 30)).toBe(earliest);
  });
});

describe("isBookable", () => {
  const slot = iv("10:00", "12:00");

  it("returns false when the slot is in the past", () => {
    expect(isBookable(slot, true, d("11:00", "2026-12-11"))).toBe(false);
  });

  it("returns false when now equals the start", () => {
    expect(isBookable(slot, true, d("10:00"))).toBe(false);
  });

  it("returns true when the slot is in the future and the host is active", () => {
    expect(isBookable(slot, true, d("09:00"))).toBe(true);
  });

  it("returns false when the host is inactive", () => {
    expect(isBookable(slot, false, d("09:00"))).toBe(false);
  });
});
