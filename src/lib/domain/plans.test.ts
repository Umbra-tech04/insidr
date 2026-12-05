import { describe, it, expect } from "vitest";
import { canAddProgram, PLAN_LIMITS } from "@/lib/domain/plans";

describe("plan limits", () => {
  it("allows three programs on STANDARD and unlimited programs on PRO", () => {
    expect(canAddProgram("STANDARD", 2)).toBe(true);
    expect(canAddProgram("STANDARD", 3)).toBe(false);
    expect(canAddProgram("PRO", 1000)).toBe(true);
    expect(PLAN_LIMITS.PRO.programs).toBe(Infinity);
  });
});
