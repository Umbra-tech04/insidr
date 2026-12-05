import { describe, expect, it } from "vitest";
import { addDays, monthGrid, monthTitle, shiftMonth } from "./calendar";

describe("calendar", () => {
  it("lays out a month from Monday, without time zone drift", () => {
    const dec = monthGrid(2026, 12); // 1 Dec 2026 is a Tuesday
    expect(dec[0]).toBeNull();
    expect(dec[1]).toBe("2026-12-01");
    expect(dec.at(-1)).toBe("2026-12-31");
    expect(dec.filter(Boolean)).toHaveLength(31);
    expect(monthGrid(2027, 2).filter(Boolean)).toHaveLength(28);
    expect(monthGrid(2026, 6)[0]).toBe("2026-06-01"); // a Monday: no blanks
  });
  it("steps days and months across year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-05", 7)).toBe("2026-12-12");
    expect(shiftMonth(2026, 12, 1)).toEqual([2027, 1]);
    expect(shiftMonth(2026, 1, -1)).toEqual([2025, 12]);
  });
  it("names the month", () => {
    expect(monthTitle(2026, 12)).toBe("December 2026");
  });
});
