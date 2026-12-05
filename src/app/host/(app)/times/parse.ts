import { dayKey, timeLabel } from "@/lib/ui/format";

/** "2026-12-12" + "18:00" read as a Belgrade wall-clock time (the server may run in another zone). Null if invalid. */
export function belgradeTime(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  for (const offset of ["+01:00", "+02:00"]) {
    const d = new Date(`${date}T${time}:00${offset}`);
    if (!Number.isNaN(d.getTime()) && dayKey(d.toISOString()) === date && timeLabel(d.toISOString()) === time) return d;
  }
  return null;
}
