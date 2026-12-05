export type Plan = "STANDARD" | "PRO";

export const PLAN_LIMITS: Record<Plan, { locations: number; programs: number }> = {
  STANDARD: { locations: 1, programs: 3 },
  PRO: { locations: 3, programs: Infinity },
};

export function canAddProgram(plan: Plan, current: number): boolean {
  return current < PLAN_LIMITS[plan].programs;
}

export function canAddLocation(plan: Plan, current: number): boolean {
  return current < PLAN_LIMITS[plan].locations;
}
