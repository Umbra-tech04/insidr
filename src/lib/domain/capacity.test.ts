import { describe, it, expect } from "vitest";
import { canConfirm } from "./capacity";

describe("canConfirm", () => {
  it("rejects a PRIVATE slot that already has a confirmed agreement", () => {
    expect(canConfirm({ groupType: "PRIVATE", maxGuests: 4 }, 2, 1, 2)).toBe(false);
  });

  it("accepts a PRIVATE slot with no confirmed bookings", () => {
    expect(canConfirm({ groupType: "PRIVATE", maxGuests: 4 }, 0, 0, 2)).toBe(true);
  });

  it("rejects a PRIVATE party above maxGuests", () => {
    expect(canConfirm({ groupType: "PRIVATE", maxGuests: 4 }, 0, 0, 5)).toBe(false);
  });

  it("accepts a PRIVATE party of exactly maxGuests", () => {
    expect(canConfirm({ groupType: "PRIVATE", maxGuests: 4 }, 0, 0, 4)).toBe(true);
  });

  it("accepts an OPEN booking that fits the remaining capacity", () => {
    expect(canConfirm({ groupType: "OPEN", maxGuests: 6 }, 4, 2, 2)).toBe(true);
  });

  it("rejects an OPEN booking that exceeds the remaining capacity", () => {
    expect(canConfirm({ groupType: "OPEN", maxGuests: 6 }, 4, 2, 3)).toBe(false);
  });

  it("rejects an OPEN booking above maxGuests on an empty slot", () => {
    expect(canConfirm({ groupType: "OPEN", maxGuests: 6 }, 0, 0, 7)).toBe(false);
  });

  it("rejects an OPEN booking on a full slot", () => {
    expect(canConfirm({ groupType: "OPEN", maxGuests: 6 }, 6, 3, 1)).toBe(false);
  });
});
