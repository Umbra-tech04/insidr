import { describe, expect, it } from "vitest";
import { when } from "./bookingCore";

describe("when", () => {
  it.each([
    ["2026-12-10T00:00:00+01:00", "10 Dec 2026, 00:00"],
    ["2026-12-10T00:05:00+01:00", "10 Dec 2026, 00:05"],
    ["2026-12-09T23:59:00+01:00", "9 Dec 2026, 23:59"],
    ["2026-07-10T00:30:00+02:00", "10 Jul 2026, 00:30"],
    ["2026-12-09T23:30:00Z", "10 Dec 2026, 00:30"],
  ])("formats %s as %s in Europe/Belgrade", (iso, expected) => {
    const text = when(new Date(iso));
    expect(text).toBe(expected);
    expect(text).not.toContain("24:");
  });
});
