import { describe, expect, it } from "vitest";
import { FOUNDER_TRIAL_DAYS, GRACE_DAYS, isActive, monthlyPrice, type Period } from "@/lib/domain/pricing";

const DAY = 86_400_000;
const signupAt = new Date("2026-01-01T10:00:00Z");
const day = (n: number) => new Date(signupAt.getTime() + n * DAY);
const period = (fromDay: number, toDay: number, overrides: Partial<Period> = {}): Period => ({
  startsAt: day(fromDay),
  endsAt: day(toDay),
  plan: "STANDARD",
  isFounder: false,
  ...overrides,
});

describe("constants", () => {
  it("uses a 90 day founder trial and a 30 day grace gap", () => {
    expect(FOUNDER_TRIAL_DAYS).toBe(90);
    expect(GRACE_DAYS).toBe(30);
  });
});

describe("isActive", () => {
  const periods = [period(0, 30)];

  it("is true inside a period", () => {
    expect(isActive(periods, day(0))).toBe(true);
    expect(isActive(periods, day(15))).toBe(true);
  });

  it("is false after the period ends (end is exclusive)", () => {
    expect(isActive(periods, day(30))).toBe(false);
    expect(isActive(periods, day(31))).toBe(false);
  });

  it("is false before the first period and with no periods", () => {
    expect(isActive(periods, day(-1))).toBe(false);
    expect(isActive([], day(0))).toBe(false);
  });

  it("is true in any of several periods and false in the gap between them", () => {
    const several = [period(60, 90), period(0, 30)];
    expect(isActive(several, day(70))).toBe(true);
    expect(isActive(several, day(45))).toBe(false);
  });
});

describe("monthlyPrice", () => {
  it("charges the list prices to non-founders", () => {
    expect(monthlyPrice([], "STANDARD", false, signupAt, day(1))).toBe(5);
    expect(monthlyPrice([], "PRO", false, signupAt, day(1))).toBe(9);
  });

  it("charges founders 3 and 7 after the trial", () => {
    expect(monthlyPrice([], "STANDARD", true, signupAt, day(120))).toBe(3);
    expect(monthlyPrice([], "PRO", true, signupAt, day(120))).toBe(7);
  });

  it("is free for founders during the 90 day trial", () => {
    expect(monthlyPrice([], "STANDARD", true, signupAt, day(89))).toBe(0);
    expect(monthlyPrice([], "PRO", true, signupAt, day(89))).toBe(0);
    expect(monthlyPrice([], "STANDARD", true, signupAt, day(91))).toBe(3);
  });

  it("keeps the founder price after a gap of exactly 30 days", () => {
    const periods = [period(90, 120, { isFounder: true }), period(150, 180, { isFounder: true })];
    expect(monthlyPrice(periods, "STANDARD", true, signupAt, day(190))).toBe(3);
  });

  it("loses the founder price after a 31 day gap, for good", () => {
    const periods = [period(90, 120, { isFounder: true }), period(151, 181, { isFounder: true })];
    expect(monthlyPrice(periods, "STANDARD", true, signupAt, day(185))).toBe(5);
    expect(monthlyPrice(periods, "PRO", true, signupAt, day(185))).toBe(9);
  });

  it("checks every gap, not only the latest one", () => {
    const periods = [period(90, 120), period(160, 190), period(200, 230)];
    expect(monthlyPrice(periods, "STANDARD", true, signupAt, day(235))).toBe(5);
  });

  it("treats renewing more than 30 days after the last period ended as a gap", () => {
    const periods = [period(90, 120, { isFounder: true })];
    expect(monthlyPrice(periods, "STANDARD", true, signupAt, day(150))).toBe(3);
    expect(monthlyPrice(periods, "STANDARD", true, signupAt, day(151))).toBe(5);
  });

  it("ignores periods that have not started yet", () => {
    const periods = [period(90, 120, { isFounder: true }), period(151, 181, { isFounder: true })];
    expect(monthlyPrice(periods, "STANDARD", true, signupAt, day(150))).toBe(3);
  });

  it("ignores period order and does not mutate the input", () => {
    const periods = Object.freeze([period(151, 181), period(90, 120)]) as Period[];
    expect(monthlyPrice(periods, "STANDARD", true, signupAt, day(185))).toBe(5);
  });
});
