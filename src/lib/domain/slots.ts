/** A time span with an absolute start and end. Shared by slots, bookings and conflict checks. */
export type Interval = { startsAt: Date; endsAt: Date };

const MS_PER_MINUTE = 60_000;

/**
 * True when two intervals overlap or are closer than `bufferMinutes`.
 * The gap is required on both sides; a gap of exactly `bufferMinutes` is allowed.
 */
export function overlapsWithBuffer(a: Interval, b: Interval, bufferMinutes: number): boolean {
  const bufferMs = bufferMinutes * MS_PER_MINUTE;
  return (
    a.startsAt.getTime() < b.endsAt.getTime() + bufferMs &&
    b.startsAt.getTime() < a.endsAt.getTime() + bufferMs
  );
}

/** Returns the conflicting existing interval with the earliest start, or null if none conflicts. */
export function findConflict(
  candidate: Interval,
  existing: Interval[],
  bufferMinutes: number,
): Interval | null {
  let earliest: Interval | null = null;
  for (const interval of existing) {
    if (!overlapsWithBuffer(candidate, interval, bufferMinutes)) continue;
    if (earliest === null || interval.startsAt.getTime() < earliest.startsAt.getTime()) {
      earliest = interval;
    }
  }
  return earliest;
}

/** A slot is bookable only if its host is active and `now` is strictly before the slot start. */
export function isBookable(slot: Interval, hostActive: boolean, now: Date): boolean {
  return hostActive && now.getTime() < slot.startsAt.getTime();
}
