import { describe, it, expect } from "vitest";
import { effectiveStatus, type BookingStatus } from "./bookingStatus";

const slot = {
  startsAt: new Date("2026-12-10T10:00:00+01:00"),
  endsAt: new Date("2026-12-10T12:00:00+01:00"),
};

const at = (time: string) => new Date(`2026-12-10T${time}:00+01:00`);

describe("effectiveStatus", () => {
  it("keeps REQUESTED before the slot starts", () => {
    expect(effectiveStatus("REQUESTED", slot, at("09:00"))).toBe("REQUESTED");
  });

  it("expires REQUESTED exactly at slot start", () => {
    expect(effectiveStatus("REQUESTED", slot, at("10:00"))).toBe("EXPIRED");
  });

  it("expires REQUESTED after slot start", () => {
    expect(effectiveStatus("REQUESTED", slot, at("11:00"))).toBe("EXPIRED");
  });

  it("keeps COUNTER_OFFERED before the slot starts", () => {
    expect(effectiveStatus("COUNTER_OFFERED", slot, at("09:00"))).toBe(
      "COUNTER_OFFERED",
    );
  });

  it("expires COUNTER_OFFERED exactly at slot start", () => {
    expect(effectiveStatus("COUNTER_OFFERED", slot, at("10:00"))).toBe(
      "EXPIRED",
    );
  });

  it("keeps EMAIL_PENDING before the slot starts", () => {
    expect(effectiveStatus("EMAIL_PENDING", slot, at("09:00"))).toBe(
      "EMAIL_PENDING",
    );
  });

  it("expires EMAIL_PENDING exactly at slot start", () => {
    expect(effectiveStatus("EMAIL_PENDING", slot, at("10:00"))).toBe("EXPIRED");
  });

  it("keeps CONFIRMED before the slot starts", () => {
    expect(effectiveStatus("CONFIRMED", slot, at("09:00"))).toBe("CONFIRMED");
  });

  it("keeps CONFIRMED while the slot is in progress", () => {
    expect(effectiveStatus("CONFIRMED", slot, at("11:00"))).toBe("CONFIRMED");
  });

  it("completes CONFIRMED exactly at slot end", () => {
    expect(effectiveStatus("CONFIRMED", slot, at("12:00"))).toBe("COMPLETED");
  });

  it("completes CONFIRMED after slot end", () => {
    expect(effectiveStatus("CONFIRMED", slot, at("13:00"))).toBe("COMPLETED");
  });

  const terminal: BookingStatus[] = [
    "DECLINED",
    "CANCELLED",
    "EXPIRED",
    "COMPLETED",
  ];
  for (const status of terminal) {
    for (const time of ["09:00", "13:00"]) {
      it(`leaves ${status} unchanged at ${time}`, () => {
        expect(effectiveStatus(status, slot, at(time))).toBe(status);
      });
    }
  }
});
