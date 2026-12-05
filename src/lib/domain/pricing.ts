import type { Plan } from "./plans";

/** One paid (or free trial) subscription period. `endsAt` is exclusive. */
export type Period = { startsAt: Date; endsAt: Date; plan: Plan; isFounder: boolean };

export const FOUNDER_TRIAL_DAYS = 90;
export const GRACE_DAYS = 30;

const DAY_MS = 86_400_000;

/** Euro amounts keep whole cents: 33.3 x 3 is 99.9, not 99.89999999999999. */
export const roundEur = (amount: number): number => Math.round(amount * 100) / 100;

const LIST_PRICE: Record<Plan, number> = { STANDARD: 5, PRO: 9 };
const FOUNDER_PRICE: Record<Plan, number> = { STANDARD: 3, PRO: 7 };

/** True when `now` falls inside any period (start inclusive, end exclusive). */
export function isActive(periods: Period[], now: Date): boolean {
  const t = now.getTime();
  return periods.some((p) => p.startsAt.getTime() <= t && t < p.endsAt.getTime());
}

/**
 * Monthly price in EUR for the next period.
 * Founders pay 0 during the first FOUNDER_TRIAL_DAYS after signup, then the founder price.
 * The founder price is lost for good once any gap between periods exceeds GRACE_DAYS,
 * including the gap between the last period's end and `now` (renewing late is a gap too).
 */
export function monthlyPrice(
  periods: Period[],
  plan: Plan,
  isFounder: boolean,
  signupAt: Date,
  now: Date,
): number {
  if (!isFounder) return LIST_PRICE[plan];
  if (now.getTime() - signupAt.getTime() < FOUNDER_TRIAL_DAYS * DAY_MS) return 0;
  return hasLongGap(periods, now) ? LIST_PRICE[plan] : FOUNDER_PRICE[plan];
}

function hasLongGap(periods: Period[], now: Date): boolean {
  // Only periods that have started by `now` count: a future period must not change today's price.
  const sorted = periods
    .filter((p) => p.startsAt.getTime() <= now.getTime())
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const graceMs = GRACE_DAYS * DAY_MS;
  let coveredUntil: number | null = null;
  for (const p of sorted) {
    if (coveredUntil !== null && p.startsAt.getTime() - coveredUntil > graceMs) return true;
    coveredUntil = Math.max(coveredUntil ?? 0, p.endsAt.getTime());
  }
  return coveredUntil !== null && now.getTime() - coveredUntil > graceMs;
}
