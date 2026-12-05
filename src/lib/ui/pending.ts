import { BookingError } from "@/lib/services/bookings";
import { registerHost as registerHostService } from "@/lib/services/hosts";
import { createProgram as createProgramService } from "@/lib/services/programs";
import { errorText } from "@/lib/ui/format";
import type { GroupType, PriceMode, Tag } from "@/lib/views";

// Thin adapters from the host pages to the backend services.

/**
 * The sentence for an error from these calls, or null if it is not one we expect (then rethrow it).
 * INVALID_INPUT messages are written for people ("Conflicts with the slot on …"), so they are shown as they are.
 */
export function actionErrorText(e: unknown): string | null {
  if (e instanceof BookingError) return e.code === "INVALID_INPUT" ? e.message : errorText(e.code);
  return null;
}

export type StopInput = { name: string; lat: number; lng: number; note: string | null };
export type ProgramInput = {
  title: string;
  description: string;
  locationId: string;
  tags: Tag[];
  priceEur: number;
  priceMode: PriceMode;
  groupType: GroupType;
  maxGuests: number;
  durationMinutes: number;
  meetingPoint: string;
  stops: StopInput[];
};
/** Returns the new tour's id. */
export function createProgram(hostId: string, input: ProgramInput): Promise<string> {
  const stops = input.stops.map(({ note, ...stop }) => (note === null ? stop : { ...stop, note }));
  return createProgramService(hostId, { ...input, stops });
}

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  phone: string;
  locationSlug: string;
  /** Codes from HOST_LANGUAGES (src/lib/domain/profile.ts), at least one. */
  languages: string[];
  isFounder: boolean;
};
export async function registerHost({ phone, ...input }: RegisterInput): Promise<void> {
  await registerHostService({ ...input, ...(phone ? { phone } : {}) });
}
