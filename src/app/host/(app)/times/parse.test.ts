import { describe, expect, it } from "vitest";
import { belgradeTime } from "./parse";

describe("belgradeTime", () => {
  it("reads a winter day and time as Belgrade time (UTC+1)", () => {
    expect(belgradeTime("2026-12-12", "18:00")?.toISOString()).toBe("2026-12-12T17:00:00.000Z");
  });

  it("reads a summer day and time as Belgrade time (UTC+2)", () => {
    expect(belgradeTime("2027-07-01", "09:30")?.toISOString()).toBe("2027-07-01T07:30:00.000Z");
  });

  it.each([
    ["", "18:00"],
    ["2026-12-12", ""],
    ["2026-13-01", "18:00"],
    ["2026-12-12", "25:00"],
    ["12/12/2026", "18:00"],
  ])("returns null for %j %j", (date, time) => {
    expect(belgradeTime(date, time)).toBeNull();
  });
});
