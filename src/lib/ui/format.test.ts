import { describe, expect, it } from "vitest";
import { dayKey, dayLabel, durationLabel, timeLabel, totalPrice } from "./format";

describe("format", () => {
  it("shows dates in Belgrade time, also across midnight UTC", () => {
    const iso = "2026-12-12T23:30:00.000Z"; // 00:30 on the 13th in Belgrade
    expect(dayKey(iso)).toBe("2026-12-13");
    expect(dayLabel(iso)).toBe("Sun 13 Dec");
    expect(timeLabel(iso)).toBe("00:30");
  });

  it("formats durations", () => {
    expect(durationLabel(45)).toBe("45 min");
    expect(durationLabel(120)).toBe("2 h");
    expect(durationLabel(90)).toBe("1 h 30 min");
  });

  it("multiplies only per-person prices", () => {
    expect(totalPrice(15, "PER_PERSON", 3)).toBe(45);
    expect(totalPrice(40, "PER_GROUP", 3)).toBe(40);
  });

  it("keeps whole cents for a price with decimals", () => {
    expect(totalPrice(33.3, "PER_PERSON", 3)).toBe(99.9);
    expect(totalPrice(8.2, "PER_PERSON", 3)).toBe(24.6);
  });
});
